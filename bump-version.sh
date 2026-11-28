#!/bin/sh
# 코드 수정 후 실행: 폰이 예전 파일을 쓰지 않도록 css/js 주소의 버전 번호를 바꿈
V=$(date +%Y%m%d-%H%M)
sed -i -E "s/\?v=[0-9]{8}-[0-9]{4}/?v=$V/g; s/v[0-9]{8}-[0-9]{4}/v$V/g" index.html card.html qr.html
echo "version: $V"
