# 头版感悟文本库

`slogans.json` 里的感悟每天一条、按 Asia/Shanghai 日期和库内顺序轮换（`anchor_date` 当天显示第一条）。往 `items` 里加一条就会自动进轮换，不用改代码。

每条必填：`id`（唯一）、`title: {zh, en}`、`body: {zh, en}`——中英都要齐，缺了这条会被跳过。

可选：`by: {zh, en}` 署名（比如 `{"zh": "—— Gunson", "en": "— Gunson"}`，有才在正文下小字显示）；`enabled: false` 先不上头版（缺省为 true）。
