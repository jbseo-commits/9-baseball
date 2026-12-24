# ./render.sh 모듈 이름들: 네 개씩 나눠 함께 그린다
f=$1; shift; P=${PYTHON:-python3}; a=("$@"); for i in 0 1 2 3; do l=(); for ((j=i;j<${#a[@]};j+=4)); do l+=(${a[j]}); done; [ ${#l[@]} -gt 0 ] && (for n in ${l[@]}; do timeout 100 $P $f.py $n > log-$n.txt 2>&1 || true; grep -qE "Error" log-$n.txt && { echo "FAIL $n"; grep Error log-$n.txt; }; done) & done; wait
