#!/usr/bin/env python3
"""一鍵合併試算表程式（在專案根目錄或 tools/ 內執行皆可）：
   python3 tools/build.py
 做的事：①payments-workbook.gs + audit-module.gs + extras.gs + helper.gs 串成 workbook-all.gs（加分隔註解與「一鍵建立全部」）
        ②複製成 workbook-all.txt、workbook-<ver>.txt（使用者貼程式用的網址檔）、part3-extras.txt、part4-helper.txt
        ③檢查 helper.gs 的「程式版本_」＝ ver.txt（先跑 ./bump.sh）④用 node 驗語法
 改完 .gs 一定要跑這支，再 commit／push。"""
import os, re, shutil, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
rd = lambda n: open(os.path.join(here, n), encoding='utf-8').read()
ver = open(os.path.join(root, 'ver.txt')).read().strip()
m = re.search(r'程式版本_\s*=\s*"(\d+)"', rd('helper.gs'))
if not m or m.group(1) != ver:
    sys.exit("✗ helper.gs 的 程式版本_ (%s) 和 ver.txt (%s) 不一致。先 ./bump.sh，再把 helper.gs 的程式版本_ 改成 ver.txt。" % (m.group(1) if m else "找不到", ver))
seps = ["/* ═══════════ 以下是查帳模組 ═══════════ */",
        "/* ═══════════ 以下是進階功能（欠繳、退會、總額對帳、舊表匯入、未入會名單） ═══════════ */",
        "/* ═══════════ 以下是小幫手側邊視窗 ═══════════ */"]
tail = '''
function 一鍵建立全部() {
  建立收費管理表();
  建立查帳模組();
  安裝異動紀錄();
}
'''
p = [rd('payments-workbook.gs'), rd('audit-module.gs'), rd('extras.gs'), rd('helper.gs')]
s = p[0] + "\n" + seps[0] + "\n\n" + p[1] + "\n" + seps[1] + "\n\n" + p[2] + "\n" + seps[2] + "\n\n" + p[3] + tail
w = lambda n, t: open(os.path.join(here, n), 'w', encoding='utf-8').write(t)
w('workbook-all.gs', s); w('workbook-all.txt', s); w('workbook-%s.txt' % ver, s)
w('part3-extras.txt', p[2]); w('part4-helper.txt', p[3] + tail)
r = subprocess.run(['node', '-e', "new Function(require('fs').readFileSync(%r,'utf8'))" % os.path.join(here, 'workbook-all.gs')], capture_output=True, text=True)
if r.returncode: sys.exit("✗ 語法錯誤：\n" + r.stderr)
print("✓ 已建置 workbook-%s.txt，%d 行，語法 OK" % (ver, s.count("\n")))
print("  使用者貼程式網址：https://kvgheu512-oss.github.io/union-guide/tools/workbook-%s.txt" % ver)
