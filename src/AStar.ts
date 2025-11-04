import { LatLngTuple, Map as LeafletMap } from "leaflet";
import { AdjListType } from "./createAdjList";

interface Node {
  index: number;
  g: number;
  h: number;
  f: number;
}

class MinHeap<T> {
  private data: T[] = [];

  constructor(private comparator: (a: T, b: T) => number) {}

  push(value: T) {
    this.data.push(value);
    this.bubbleUp(this.data.length - 1);
  }

  pop(): T | undefined {
    if (this.data.length === 0) {
      return undefined;
    }

    const top = this.data[0];
    const last = this.data.pop()!;

    if (this.data.length > 0) {
      this.data[0] = last;
      this.bubbleDown(0);
    }

    return top;
  }

  isEmpty(): boolean {
    return this.data.length === 0;
  }

  private bubbleUp(index: number) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.comparator(this.data[index], this.data[parentIndex]) >= 0) {
        break;
      }
      [this.data[index], this.data[parentIndex]] = [
        this.data[parentIndex],
        this.data[index],
      ];
      index = parentIndex;
    }
  }

  private bubbleDown(index: number) {
    const length = this.data.length;
    while (true) {
      const left = index * 2 + 1;
      const right = index * 2 + 2;
      let smallest = index;

      if (
        left < length &&
        this.comparator(this.data[left], this.data[smallest]) < 0
      ) {
        smallest = left;
      }

      if (
        right < length &&
        this.comparator(this.data[right], this.data[smallest]) < 0
      ) {
        smallest = right;
      }

      if (smallest === index) {
        break;
      }

      [this.data[index], this.data[smallest]] = [
        this.data[smallest],
        this.data[index],
      ];
      index = smallest;
    }
  }
}

export const calculateDistance = (
  start: LatLngTuple,
  end: LatLngTuple
): number => {
  const [lat1, lng1] = start;
  const [lat2, lng2] = end;
  const dx = lat2 - lat1;
  const dy = lng2 - lng1;
  return Math.sqrt(dx * dx + dy * dy);
};

const AStar = (
  map: LeafletMap,
  Adj: AdjListType,
  startInd: number,
  finishInd: number
): number[] => {
  void map;

  const openSet = new MinHeap<Node>((a, b) => a.f - b.f);
  const closedSet = new Set<number>();
  const gScores = new Map<number, number>();
  const parentMap = new Map<number, number | undefined>();
  const heuristicCache = new Map<number, number>();

  const getHeuristic = (index: number) => {
    let value = heuristicCache.get(index);
    if (value === undefined) {
      value = calculateDistance(Adj.vertexes[index], Adj.vertexes[finishInd]);
      heuristicCache.set(index, value);
    }
    return value;
  };

  const startNode: Node = { index: startInd, g: 0, h: 0, f: 0 };
  openSet.push(startNode);
  gScores.set(startInd, 0);
  parentMap.set(startInd, undefined);

  while (!openSet.isEmpty()) {
    const currentNode = openSet.pop();
    if (!currentNode) {
      break;
    }

    if (closedSet.has(currentNode.index)) {
      continue;
    }

    const recordedG = gScores.get(currentNode.index);
    if (recordedG !== undefined && currentNode.g > recordedG) {
      continue;
    }

    if (currentNode.index === finishInd) {
      const path: number[] = [];
      let current: number | undefined = finishInd;
      while (current !== undefined) {
        path.unshift(current);
        current = parentMap.get(current);
      }
      return path;
    }

    closedSet.add(currentNode.index);

    const neighbors = Adj.Adj[currentNode.index];

    for (const neighborIndex of neighbors) {
      if (closedSet.has(neighborIndex)) {
        continue;
      }

      const gValue =
        currentNode.g +
        calculateDistance(
          Adj.vertexes[currentNode.index],
          Adj.vertexes[neighborIndex]
        );

      if (gValue >= (gScores.get(neighborIndex) ?? Number.POSITIVE_INFINITY)) {
        continue;
      }

      const hValue = getHeuristic(neighborIndex);
      gScores.set(neighborIndex, gValue);
      parentMap.set(neighborIndex, currentNode.index);
      openSet.push({
        index: neighborIndex,
        g: gValue,
        h: hValue,
        f: gValue + hValue,
      });
    }
  }

  return [];
};

export default AStar;
