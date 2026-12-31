set -eu
umask 077
data="${XDG_DATA_HOME:-$HOME/.local/share}/lfai-ghost"
mkdir -p "$data"
model=ggml-base.en-q5_1.bin
check(){ printf '%s  %s\n' 4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f "$1" |sha256sum -c -; }
if [ ! -f "$data/$model" ];then
 curl --max-time 250 -fsSL --retry 2 "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/$model" -o "$data/$model.part"
 check "$data/$model.part"
 mv "$data/$model.part" "$data/$model"
fi
check "$data/$model"
rev=96ec4d9823e9d0211944172da35f9f29134af990
dir="$data/build-whisper-$rev"
mkdir -p "$dir"
cd "$dir"
if [ ! -f whisper.tar.gz ];then
 curl -fsSL --retry 2 "https://codeload.github.com/ggml-org/whisper.cpp/tar.gz/$rev" -o source.partial
 mv source.partial whisper.tar.gz
fi
printf '%s  %s\n' 4d46e659151f31535b3947e322a58b0c604d3cbe93dfb284294e989a19d25ad7 whisper.tar.gz | sha256sum -c -
tar -xzf whisper.tar.gz --strip-components=1
cmake -G Ninja -S . -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DGGML_OPENMP=OFF -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF -DGGML_CUDA=OFF -DGGML_VULKAN=OFF -DGGML_METAL=OFF -DWHISPER_BUILD_EXAMPLES=ON
cmake --build build --target whisper-cli --parallel 2
install -m 700 build/bin/whisper-cli "$data/whisper-cli"
