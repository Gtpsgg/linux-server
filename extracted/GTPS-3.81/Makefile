# Build GTPS (Ubuntu/Debian): sudo apt install build-essential
CXX ?= g++
CC  ?= gcc
ENET_SRC = callbacks compress host list packet peer protocol unix
ENET_OBJ = $(addprefix build/enet_,$(addsuffix .o,$(ENET_SRC)))

all: gtps

build:
	mkdir -p build

build/enet_%.o: src/enet/%.c | build
	$(CC) -O2 -c -Isrc/enet/include $< -o $@

gtps: src/gtps.cpp src/json.hpp src/GTAPI.h $(ENET_OBJ)
	$(CXX) -O2 -std=c++14 -w src/gtps.cpp $(ENET_OBJ) -o gtps -lpthread

clean:
	rm -rf build gtps
