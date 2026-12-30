#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""REST API 并发迁移 R2 图片到 APAC 桶，key 保持不变。"""
import json, os, sys, urllib.request, urllib.error, concurrent.futures, time

ACC = os.environ["CLOUDFLARE_ACCOUNT_ID"]
EMAIL = os.environ["CLOUDFLARE_EMAIL"]
KEY = os.environ["CLOUDFLARE_API_KEY"]
SRC = "commerce-images"
DST = "commerce-images-apac"
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACC}/r2/buckets"
CT = {"webp": "image/webp", "jpg": "image/jpeg", "jpeg": "image/jpeg",
      "png": "image/png", "gif": "image/gif", "avif": "image/avif"}

def ctype(key):
    return CT.get(key.rsplit(".", 1)[-1].lower(), "application/octet-stream")

def headers(ct=None):
    h = {"X-Auth-Email": EMAIL, "X-Auth-Key": KEY}
    if ct: h["Content-Type"] = ct
    return h

def req(method, url, data=None, ct=None):
    r = urllib.request.Request(url, data=data, method=method, headers=headers(ct))
    with urllib.request.urlopen(r, timeout=30) as resp:
        return resp.read()

def migrate(key):
    try:
        src_url = f"{BASE}/{SRC}/objects/{key}"
        dst_url = f"{BASE}/{DST}/objects/{key}"
        body = req("GET", src_url)
        if not body:
            return key, "源对象为空"
        req("PUT", dst_url, data=body, ct=ctype(key))
        return key, None
    except urllib.error.HTTPError as e:
        return key, f"HTTP {e.code}: {e.read()[:120].decode(errors='ignore')}"
    except Exception as e:
        return key, f"{type(e).__name__}: {e}"

def main():
    keys = json.load(open("/tmp/keys.json"))
    total = len(keys)
    ok, fail = 0, []
    t0 = time.time()
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        for i, (key, err) in enumerate(ex.map(migrate, keys), 1):
            if err:
                fail.append({"key": key, "err": err})
                print(f"[FAIL] {key} {err}", flush=True)
            else:
                ok += 1
            if i % 50 == 0:
                print(f"进度 {i}/{total} 成功 {ok} 失败 {len(fail)} 用时 {time.time()-t0:.0f}s", flush=True)
    json.dump(fail, open("/tmp/migrate_fail.txt", "w"), ensure_ascii=False, indent=0)
    print(f"完成：成功 {ok}/{total}，失败 {len(fail)}，用时 {time.time()-t0:.0f}s", flush=True)

if __name__ == "__main__":
    main()
