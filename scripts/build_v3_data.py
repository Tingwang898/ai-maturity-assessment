#!/usr/bin/env python3
"""Build the browser-ready assessment data from the V3 master assessment tab."""

import json
import sys
from pathlib import Path

import openpyxl


MATURITY_LEVELS = [
    {"score": 1, "name": "构想级", "summary": "完全没有 / 未启动"},
    {"score": 2, "name": "探索级", "summary": "有零散动作 / 个别试点"},
    {"score": 3, "name": "发展级", "summary": "已有初步机制 / 局部落地"},
    {"score": 4, "name": "转型级", "summary": "较成熟 / 有制度、有流程"},
    {"score": 5, "name": "重塑级", "summary": "体系化、规模化、持续优化"},
]


def main(source_path: str, output_path: str) -> None:
    workbook = openpyxl.load_workbook(source_path, read_only=True, data_only=True)
    sheet = workbook["评估表_全"]
    rows = list(sheet.iter_rows(values_only=True))
    headers = list(rows[0])
    index = {name: position for position, name in enumerate(headers)}
    role_headers = [name for name in headers[15:] if name]

    themes = []
    questions = []
    current_theme = None
    current_secondary = None
    current_secondary_definition = None
    current_inclusion = None

    for source_row, row in enumerate(rows[1:], start=2):
        if row[index["一级维度"]]:
            current_theme = row[index["一级维度"]]
            if current_theme not in themes:
                themes.append(current_theme)
        if row[index["二级维度"]]:
            current_secondary = row[index["二级维度"]]
        if row[index["二级维度定义"]]:
            current_secondary_definition = row[index["二级维度定义"]]
        if row[index["是否纳入"]] is not None:
            current_inclusion = row[index["是否纳入"]]

        question_text = row[index["评估问题"]]
        if not question_text or current_inclusion == "否":
            continue

        roles = [
            role for role in role_headers
            if row[index[role]] == "Y"
        ]
        if len(roles) != 1:
            raise ValueError(f"Row {source_row} must have exactly one 主责评估人 Y, found {roles!r}")

        questions.append({
            "id": f"v3-q-{len(questions) + 1:03d}",
            "sourceRow": source_row,
            "theme": current_theme,
            "secondary": current_secondary,
            "secondaryDefinition": current_secondary_definition,
            "dimension": row[index["维度"]],
            "question": question_text,
            "levels": [row[index[f"{score}分"]] for score in range(1, 6)],
            "necessity": row[index["必要性"]],
            "weight": row[index["权重"]],
            "primaryAssessor": row[index["主责评估人"]],
            "roles": roles,
        })

    payload = {
        "sourceVersion": "v3.0",
        "themes": themes,
        "maturityLevels": MATURITY_LEVELS,
        "roles": role_headers,
        "questions": questions,
    }
    output = "window.ASSESSMENT_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n"
    Path(output_path).write_text(output, encoding="utf-8")
    print(json.dumps({"questions": len(questions), "roles": role_headers, "themes": themes}, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: build_v3_data.py SOURCE_XLSX OUTPUT_JS")
    main(sys.argv[1], sys.argv[2])
