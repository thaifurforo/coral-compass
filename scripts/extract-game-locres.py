"""Extrai Game.locres da instalação local. Não grava dump no catálogo publicado."""

from __future__ import annotations

import argparse
import ctypes
import json
import os
import struct
from pathlib import Path

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

LOCRES_MAGIC = bytes.fromhex("0e147475674a03fc4a15909dc3377f1b")


def aes_decrypt(key: bytes, data: bytes) -> bytes:
    pad = (16 - (len(data) % 16)) % 16
    raw = data + (b"\x00" * pad)
    out = Cipher(algorithms.AES(key), modes.ECB()).decryptor().update(raw)
    return out[: len(data)]


class Reader:
    def __init__(self, data: bytes, pos: int = 0):
        self.data = data
        self.pos = pos

    def take(self, n: int) -> bytes:
        chunk = self.data[self.pos : self.pos + n]
        self.pos += n
        return chunk

    def i32(self) -> int:
        value = struct.unpack_from("<i", self.data, self.pos)[0]
        self.pos += 4
        return value

    def u32(self) -> int:
        value = struct.unpack_from("<I", self.data, self.pos)[0]
        self.pos += 4
        return value

    def i64(self) -> int:
        value = struct.unpack_from("<q", self.data, self.pos)[0]
        self.pos += 8
        return value

    def u64(self) -> int:
        value = struct.unpack_from("<Q", self.data, self.pos)[0]
        self.pos += 8
        return value

    def fstring(self) -> str:
        length = self.i32()
        if length == 0:
            return ""
        if length < 0:
            length = -length
            return self.take(length * 2).decode("utf-16le", errors="replace").rstrip("\x00")
        return self.take(length).decode("utf-8", errors="replace").rstrip("\x00")

    def tarray_u8(self) -> bytes:
        return self.take(self.i32())


def parse_locres(data: bytes) -> dict[tuple[str, str], str]:
    if data[:16] != LOCRES_MAGIC:
        raise RuntimeError("magic locres inválido")
    reader = Reader(data, 16)
    version = reader.take(1)[0]
    if version != 3:
        raise RuntimeError(f"versão locres {version}")
    strings_offset = reader.i64()
    reader.u32()
    entries: list[tuple[str, str, int]] = []
    for _ in range(reader.u32()):
        reader.u32()
        namespace = reader.fstring()
        for _key in range(reader.u32()):
            reader.u32()
            key = reader.fstring()
            reader.u32()
            index = reader.i32()
            entries.append((namespace, key, index))
    strings_reader = Reader(data, strings_offset)
    strings = []
    for _ in range(strings_reader.u32()):
        strings.append(strings_reader.fstring())
        strings_reader.i32()
    table = {}
    for namespace, key, index in entries:
        if 0 <= index < len(strings):
            table[(namespace, key)] = strings[index]
    return table


def load_oodle(dll_path: Path):
    oodle = ctypes.WinDLL(str(dll_path))
    oodle.OodleLZ_Decompress.restype = ctypes.c_int64
    oodle.OodleLZ_Decompress.argtypes = [
        ctypes.c_void_p,
        ctypes.c_int64,
        ctypes.c_void_p,
        ctypes.c_int64,
        ctypes.c_int32,
        ctypes.c_int32,
        ctypes.c_int32,
        ctypes.c_void_p,
        ctypes.c_int64,
        ctypes.c_void_p,
        ctypes.c_void_p,
        ctypes.c_void_p,
        ctypes.c_int64,
        ctypes.c_int32,
    ]
    return oodle


def find_oodle_dll(explicit: str | None) -> Path:
    candidates = []
    if explicit:
        candidates.append(Path(explicit))
    env = os.environ.get("CORAL_OODLE_DLL")
    if env:
        candidates.append(Path(env))
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    raise RuntimeError("Informe a DLL Oodle em --oodle ou CORAL_OODLE_DLL.")


def parse_key(value: str) -> bytes:
    hex_key = value.strip().lower().removeprefix("0x")
    key = bytes.fromhex(hex_key)
    if len(key) != 32:
        raise RuntimeError("A chave AES precisa ter 32 bytes.")
    return key


def read_footer(pak: Path) -> dict:
    size = pak.stat().st_size
    with pak.open("rb") as handle:
        handle.seek(max(0, size - 256))
        tail = handle.read(256)
    magic = bytes.fromhex("e1126f5a")
    index = tail.rfind(magic)
    if index < 0:
        raise RuntimeError("Footer do pak não encontrado.")
    footer = tail[index:]
    version = struct.unpack_from("<I", footer, 4)[0]
    index_offset = struct.unpack_from("<Q", footer, 8)[0]
    index_size = struct.unpack_from("<Q", footer, 16)[0]
    methods = []
    offset = 44
    while offset + 32 <= len(footer):
        name = footer[offset : offset + 32].split(b"\x00", 1)[0].decode("ascii", errors="ignore")
        if name:
            methods.append(name)
        offset += 32
    return {
        "version": version,
        "index_offset": index_offset,
        "index_size": index_size,
        "methods": ["None", *methods],
    }


def decode_entry(encoded: bytes, offset: int, methods: list[str]) -> dict:
    cursor = offset
    bitfield = struct.unpack_from("<I", encoded, cursor)[0]
    cursor += 4
    if (bitfield & 0x3F) == 0x3F:
        cursor += 4
    compression_index = (bitfield >> 23) & 0x3F
    method = methods[compression_index] if compression_index < len(methods) else "None"
    if bitfield & (1 << 31):
        file_offset = struct.unpack_from("<I", encoded, cursor)[0]
        cursor += 4
    else:
        file_offset = struct.unpack_from("<Q", encoded, cursor)[0]
        cursor += 8
    if bitfield & (1 << 30):
        uncompressed = struct.unpack_from("<I", encoded, cursor)[0]
        cursor += 4
    else:
        uncompressed = struct.unpack_from("<Q", encoded, cursor)[0]
        cursor += 8
    if method != "None":
        if bitfield & (1 << 29):
            compressed = struct.unpack_from("<I", encoded, cursor)[0]
            cursor += 4
        else:
            compressed = struct.unpack_from("<Q", encoded, cursor)[0]
            cursor += 8
    else:
        compressed = uncompressed
    blocks = (bitfield >> 6) & 0xFFFF
    block_lens = []
    for _ in range(blocks):
        block_lens.append(struct.unpack_from("<I", encoded, cursor)[0])
        cursor += 4
    struct_size = 8 * 3 + 4 * 2 + 1 + 20
    if method != "None":
        struct_size += 4 + blocks * 16
    return {
        "offset": file_offset,
        "uncompressed": uncompressed,
        "compressed": compressed,
        "encrypted": bool(bitfield & (1 << 22)),
        "method": method,
        "block_lens": block_lens,
        "struct_size": struct_size,
    }


def read_directory_index(pak: Path, key: bytes, footer: dict) -> dict[str, int]:
    with pak.open("rb") as handle:
        handle.seek(footer["index_offset"])
        primary = aes_decrypt(key, handle.read(footer["index_size"]))
    reader = Reader(primary)
    reader.fstring()
    reader.i32()
    reader.u64()
    if reader.u32():
        reader.i64()
        reader.i64()
        reader.take(20)
    if not reader.u32():
        raise RuntimeError("Pak sem índice de diretório.")
    directory_offset = reader.i64()
    directory_size = reader.i64()
    reader.take(20)
    encoded = reader.tarray_u8()
    with pak.open("rb") as handle:
        handle.seek(directory_offset)
        directory = aes_decrypt(key, handle.read(directory_size))
    reader = Reader(directory)
    files = {}
    for _ in range(reader.i32()):
        dirname = reader.fstring()
        for _file in range(reader.i32()):
            filename = reader.fstring()
            files[dirname + filename] = reader.i32()
    return files, encoded


def extract_file(pak: Path, oodle, entry: dict) -> bytes:
    if entry["encrypted"]:
        raise RuntimeError("Arquivo de localização criptografado; extração não suportada neste script.")
    if entry["method"] == "None":
        with pak.open("rb") as handle:
            handle.seek(entry["offset"] + entry["struct_size"])
            return handle.read(entry["uncompressed"])
    if entry["method"] != "Oodle":
        raise RuntimeError(f"Compressão não suportada: {entry['method']}")
    out = bytearray()
    remaining = entry["uncompressed"]
    position = entry["offset"] + entry["struct_size"]
    block_size = 262144
    with pak.open("rb") as handle:
        for compressed_len in entry["block_lens"]:
            handle.seek(position)
            compressed = handle.read(compressed_len)
            raw_len = min(block_size, remaining)
            buf = ctypes.create_string_buffer(raw_len)
            written = oodle.OodleLZ_Decompress(
                compressed, len(compressed), buf, raw_len, 1, 0, 0, None, 0, None, None, None, 0, 3
            )
            if written != raw_len:
                raise RuntimeError("Falha ao descomprimir bloco Oodle.")
            out.extend(buf.raw)
            remaining -= raw_len
            position += compressed_len
    return bytes(out)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pak", default=os.environ.get("CORAL_ISLAND_PAK"))
    parser.add_argument("--aes-key", default=os.environ.get("CORAL_ISLAND_AES_KEY"))
    parser.add_argument("--oodle", default=os.environ.get("CORAL_OODLE_DLL"))
    parser.add_argument("--out", default=str(Path(__file__).resolve().parents[1] / ".ingest" / "game-locres" / "entries.json"))
    args = parser.parse_args()
    if not args.pak:
        raise RuntimeError("Informe o pak em --pak ou CORAL_ISLAND_PAK.")
    if not args.aes_key:
        raise RuntimeError("Informe a chave AES do pak em --aes-key ou CORAL_ISLAND_AES_KEY.")

    pak = Path(args.pak)
    key = parse_key(args.aes_key)
    footer = read_footer(pak)
    files, encoded = read_directory_index(pak, key, footer)
    oodle = load_oodle(find_oodle_dll(args.oodle))

    en_path = "ProjectCoral/Content/Localization/Game/en/Game.locres"
    pt_path = "ProjectCoral/Content/Localization/Game/pt-BR/Game.locres"
    en = parse_locres(extract_file(pak, oodle, decode_entry(encoded, files[en_path], footer["methods"])))
    pt = parse_locres(extract_file(pak, oodle, decode_entry(encoded, files[pt_path], footer["methods"])))

    rows = []
    for (namespace, key_name), english in en.items():
        rows.append(
            {
                "ns": namespace,
                "key": key_name,
                "en": english,
                "pt": pt.get((namespace, key_name)),
            }
        )

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    print(f"entradas={len(rows)} arquivo={out}")


if __name__ == "__main__":
    main()
