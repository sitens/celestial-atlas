"""Generate and validate Celestial Atlas narration MP3s and their manifest."""

import argparse
import asyncio
import json
import re
import sys
from pathlib import Path

import edge_tts
from mutagen.mp3 import MP3

PROJECT_DIR = Path(__file__).resolve().parent.parent
CONTENT_PATH = Path(__file__).with_name("narration_content.json")
NARRATION_DIR = PROJECT_DIR / "site" / "narration"
MANIFEST_PATH = NARRATION_DIR / "manifest.json"
EXPECTED_IDS = (
    "welcome",
    "place-time",
    "solar-system",
    "earth-sky",
    "eclipses-weather",
    "worlds",
    "stars-galaxy",
    "neighbourhood",
    "collision",
    "sun-life",
    "finish",
)


def load_content():
    with CONTENT_PATH.open(encoding="utf-8") as handle:
        content = json.load(handle)

    if content.get("version") != 1 or content.get("language") != "en":
        raise ValueError("Narration content must specify version 1 and language en")
    if not content.get("voice", "").startswith("en-US-"):
        raise ValueError("Narration voice must be an en-US voice")
    if not re.fullmatch(r"-\d+%", content.get("rate", "")):
        raise ValueError("Narration rate must be a negative percentage")

    chapters = content.get("chapters")
    if not isinstance(chapters, list) or len(chapters) != len(EXPECTED_IDS):
        raise ValueError(f"Expected exactly {len(EXPECTED_IDS)} chapters")
    if tuple(chapter.get("id") for chapter in chapters) != EXPECTED_IDS:
        raise ValueError("Chapter ids or order do not match the required narration sequence")

    for chapter in chapters:
        if not chapter.get("transcript"):
            raise ValueError(f"{chapter['id']} has no transcript")

    tour_path = PROJECT_DIR / "src" / "js" / "57_tour.js"
    source = tour_path.read_text(encoding="utf-8")
    block_match = re.search(
        r"const TOUR_CHAPTERS = \[(.*?)\n\];", source, re.DOTALL
    )
    if not block_match:
        raise ValueError("Could not locate TOUR_CHAPTERS in 57_tour.js")
    chapter_pattern = re.compile(
        r"\{ id: '([^']+)', title: '((?:\\'|[^'])*)', "
        r"eyebrow: '((?:\\'|[^'])*)', text: '((?:\\'|[^'])*)'"
    )
    expected = []
    for match in chapter_pattern.finditer(block_match.group(1)):
        chapter_id, title, _eyebrow, text = match.groups()
        title = title.replace("\\'", "'")
        text = text.replace("\\'", "'")
        expected.append((chapter_id, f"{title}. {text}"))
    actual = [(chapter["id"], chapter["transcript"]) for chapter in chapters]
    if actual != expected:
        raise ValueError("Transcripts must exactly match each tour title plus visible text")
    return content


async def resolve_voice(preferred_voice):
    voices = await edge_tts.list_voices()
    available = {voice["ShortName"] for voice in voices}
    if preferred_voice in available:
        return preferred_voice
    fallback = "en-US-AvaNeural"
    if fallback in available:
        print(f"Voice {preferred_voice} unavailable; using {fallback}", file=sys.stderr)
        return fallback
    raise RuntimeError(f"Neither {preferred_voice} nor {fallback} is available")


async def synthesize_chapter(chapter, voice, rate, output_path):
    communicate = edge_tts.Communicate(chapter["transcript"], voice, rate=rate)
    await communicate.save(str(output_path))


def validate_outputs(content, voice):
    chapters = {}
    total_duration = 0.0
    for chapter in content["chapters"]:
        chapter_id = chapter["id"]
        relative_url = f"narration/en/{chapter_id}.mp3"
        audio_path = NARRATION_DIR.parent / relative_url
        if not audio_path.is_file() or audio_path.stat().st_size == 0:
            raise ValueError(f"Missing or empty narration file: {audio_path}")

        audio = MP3(audio_path)
        duration = float(audio.info.length)
        if duration <= 3.0:
            raise ValueError(f"{chapter_id} duration is {duration:.3f}s; expected > 3s")
        chapters[chapter_id] = {
            "url": relative_url,
            "duration": round(duration, 3),
            "transcript": chapter["transcript"],
        }
        total_duration += duration

    manifest = {
        "version": 1,
        "languages": {"en": {"voice": voice, "chapters": chapters}},
    }
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    with MANIFEST_PATH.open(encoding="utf-8") as handle:
        parsed = json.load(handle)
    if parsed != manifest:
        raise ValueError("Manifest did not round-trip through JSON correctly")
    return total_duration


async def generate():
    content = load_content()
    voice = await resolve_voice(content["voice"])
    output_dir = NARRATION_DIR / "en"
    output_dir.mkdir(parents=True, exist_ok=True)

    for chapter in content["chapters"]:
        output_path = output_dir / f"{chapter['id']}.mp3"
        print(f"Generating {chapter['id']}...", flush=True)
        await synthesize_chapter(chapter, voice, content["rate"], output_path)

    total_duration = validate_outputs(content, voice)
    print(f"Validated {len(content['chapters'])} chapters; total {total_duration:.3f}s")
    print(f"Manifest: {MANIFEST_PATH}")


def validate_existing():
    content = load_content()
    with MANIFEST_PATH.open(encoding="utf-8") as handle:
        manifest = json.load(handle)
    voice = manifest["languages"]["en"]["voice"]
    total_duration = validate_outputs(content, voice)
    print(f"Validated {len(content['chapters'])} chapters; total {total_duration:.3f}s")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--validate-only",
        action="store_true",
        help="Validate existing MP3s and rebuild the manifest without synthesizing audio",
    )
    args = parser.parse_args()
    if args.validate_only:
        validate_existing()
    else:
        asyncio.run(generate())


if __name__ == "__main__":
    main()
