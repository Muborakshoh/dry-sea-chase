# sheet.sh out a b [c d]
cd "$(dirname "$0")/../shots"; o=$1; shift; i=""; for f in $@; do i="$i -i $f.png"; done
case $# in 2) F="[0][1]hstack";; 3) F="[0][1][2]hstack=3";; 4) F="[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack";; 6) F="[0][1]hstack[a];[2][3]hstack[b];[4][5]hstack[c];[a][b][c]vstack=3";; esac
ffmpeg -y -loglevel error $i -filter_complex "$F,scale=${SW:-1800}:-1" $o.png
