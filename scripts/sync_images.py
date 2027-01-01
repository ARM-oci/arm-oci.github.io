#!/usr/bin/env python3
"""Sync ARM-oci monorepo projects and README metadata into images.json."""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys

VALID_CATEGORIES = {"data", "devops", "apps"}


def parse_simple_yaml(path: str) -> dict[str, str]:
    data: dict[str, str] = {}
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.split("#", 1)[0].strip()
            if not line or ":" not in line:
                continue
            k, v = line.split(":", 1)
            data[k.strip()] = v.strip().strip('"').strip("'")
    return data


def read_project_version(project_dir: str) -> tuple[str, dict[str, str]]:
    cfg_path = os.path.join(project_dir, "config.yaml")
    df_path = os.path.join(project_dir, "Dockerfile")
    cfg = parse_simple_yaml(cfg_path) if os.path.isfile(cfg_path) else {}

    version = cfg.get("version", "")
    if not version and os.path.isfile(df_path):
        with open(df_path, encoding="utf-8") as f:
            for line in f:
                m = re.match(r"^ARG\s+VERSION=(.+)$", line.strip())
                if m:
                    version = m.group(1).strip().strip('"').strip("'")
                    break
    return version, cfg


def parse_readme(readme_path: str) -> tuple[dict[str, dict[str, str]], list[dict[str, str]]]:
    available: dict[str, dict[str, str]] = {}
    retired: list[dict[str, str]] = []

    if not os.path.isfile(readme_path):
        return available, retired

    with open(readme_path, encoding="utf-8") as f:
        content = f.read()

    # Available Images table row:
    # | **name** | [owner/repo](url) | [#123](issue_url) | `1.2.3` | `docker pull ...` |
    avail_re = re.compile(
        r"^\|\s*\*\*(?P<name>[^*]+)\*\*\s*"
        r"\|\s*\[(?P<upstream>[^\]]+)\]\((?P<upstream_url>[^)]+)\)\s*"
        r"\|\s*\[(?P<issue_raw>[^\]]+)\]\((?P<issue_url>[^)]+)\)\s*"
        r"\|\s*`(?P<version>[^`]+)`\s*\|",
        re.MULTILINE,
    )
    for m in avail_re.finditer(content):
        name = m.group("name").strip()
        issue_raw = m.group("issue_raw").strip()
        issue_url = m.group("issue_url").strip()
        if "/pull/" in issue_url and not issue_raw.upper().startswith("PR"):
            issue_label = f"PR {issue_raw}"
        else:
            issue_label = issue_raw
        available[name] = {
            "upstream": m.group("upstream").strip(),
            "upstreamUrl": m.group("upstream_url").strip(),
            "issueLabel": issue_label,
            "issueUrl": issue_url,
            "readmeVersion": m.group("version").strip(),
        }

    # Retired Images table (under ## Retired Images)
    retired_section = re.search(r"##\s+Retired Images\s*(.*?)(?=\n##\s+|\Z)", content, re.DOTALL)
    if retired_section:
        ret_re = re.compile(
            r"^\|\s*\*\*(?P<name>[^*]+)\*\*\s*"
            r"\|\s*`?(?P<replacement>[^|`]+)`?\s*"
            r"\|\s*\[(?P<ref_label>[^\]]+)\]\((?P<ref_url>[^)]+)\)\s*\|",
            re.MULTILINE,
        )
        for m in ret_re.finditer(retired_section.group(1)):
            retired.append(
                {
                    "name": m.group("name").strip(),
                    "replacement": m.group("replacement").strip(),
                    "referenceLabel": m.group("ref_label").strip(),
                    "referenceUrl": m.group("ref_url").strip(),
                }
            )

    return available, retired


def load_existing(output_path: str) -> dict[str, dict[str, str]]:
    if not os.path.isfile(output_path):
        return {}
    with open(output_path, encoding="utf-8") as f:
        data = json.load(f)
    items = data.get("images", data) if isinstance(data, dict) else data
    return {item["name"]: item for item in items if isinstance(item, dict) and "name" in item}


def discover_projects(monorepo_dir: str) -> list[str]:
    projects_glob = os.path.join(monorepo_dir, "projects", "*")
    names = []
    for d in sorted(glob.glob(projects_glob)):
        if not os.path.isdir(d):
            continue
        if os.path.isfile(os.path.join(d, "Dockerfile")) or os.path.isfile(os.path.join(d, "config.yaml")):
            names.append(os.path.basename(d))
    return names


def build_catalog(monorepo_dir: str, existing_by_name: dict[str, dict[str, str]]) -> dict:
    readme_avail, retired = parse_readme(os.path.join(monorepo_dir, "README.md"))
    projects = discover_projects(monorepo_dir)

    images = []
    for name in projects:
        project_dir = os.path.join(monorepo_dir, "projects", name)
        version, cfg = read_project_version(project_dir)
        meta = readme_avail.get(name, {})
        prev = existing_by_name.get(name, {})

        resolved_version = version or meta.get("readmeVersion") or prev.get("version") or "unknown"
        upstream = meta.get("upstream") or cfg.get("repo") or prev.get("upstream") or ""
        issue_label = meta.get("issueLabel") or prev.get("issueLabel") or ""
        issue_url = meta.get("issueUrl") or prev.get("issueUrl") or ""

        desc = cfg.get("description") or prev.get("desc") or f"Native linux/arm64 container image for {name}"
        cat = cfg.get("category") or prev.get("cat") or "devops"
        if cat not in VALID_CATEGORIES:
            cat = "devops"

        images.append(
            {
                "name": name,
                "desc": desc,
                "cat": cat,
                "version": resolved_version,
                "upstream": upstream,
                "issueLabel": issue_label,
                "issueUrl": issue_url,
            }
        )

    return {
        "images": images,
        "retired": retired,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate images.json from the ARM-oci monorepo.")
    parser.add_argument("--monorepo", required=True, help="Path to local checkout of ARM-oci/arm-oci")
    parser.add_argument("--output", default="images.json", help="Path to images.json to write")
    args = parser.parse_args()

    if not os.path.isdir(os.path.join(args.monorepo, "projects")):
        sys.exit(f"Error: {args.monorepo}/projects not found")

    existing_by_name = load_existing(args.output)
    catalog = build_catalog(args.monorepo, existing_by_name)

    rendered = json.dumps(catalog, indent=2) + "\n"
    if os.path.isfile(args.output):
        with open(args.output, encoding="utf-8") as f:
            if f.read() == rendered:
                print(f"No changes to {args.output} ({len(catalog['images'])} images, {len(catalog['retired'])} retired).")
                return 0

    with open(args.output, "w", encoding="utf-8") as f:
        f.write(rendered)

    print(f"Updated {args.output}: {len(catalog['images'])} images, {len(catalog['retired'])} retired.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
