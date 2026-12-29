import test from "node:test";
import assert from "node:assert/strict";
import { emptyExploreFilters, episodeTopic, exploreTopics, findLessons } from "@/story/explore";
import type { EpisodeInfo, World, Series } from "@/story/schema";
import { languages } from "@/content/catalog";

const world: World = { id: "sample", title: "Sample World", language: "en", cover: "cover", tags: [], description: "A story world" };
const group: Series = { id: "family", world: "sample", title: "Family Stories", image: "cover" };
const episodes: EpisodeInfo[] = [
  { id: "sample-one", world: "sample", title: "First", image: "one", location: "Home", level: "Beginner",
    minutes: 3, series: "family", episode_number: 1, learning: { topic: "Greetings", tags: ["hello"] } },
  { id: "sample-two", world: "sample", title: "Second", image: "two", location: "Cafe", level: "Intermediate",
    minutes: 1, learning: { topic: "Food & drinks", keyExpressions: ["tea"] } },
];
const find = (query = "", filters = emptyExploreFilters, sort: "Learning order" | "Shortest" | "Difficulty" = "Learning order") =>
  findLessons(episodes, [world], [group], languages, query, filters, sort);

test("topics and search use structured learning metadata and catalogue names", () => {
  assert.equal(episodeTopic(episodes[0]), "Greetings");
  assert.deepEqual(exploreTopics(episodes), ["Greetings", "Food & drinks"]);
  assert.deepEqual(find("hello").map(ep => ep.id), ["sample-one"]);
  assert.deepEqual(find("tea").map(ep => ep.id), ["sample-two"]);
  assert.deepEqual(find("family stories").map(ep => ep.id), ["sample-one"]);
  assert.equal(find("sample world").length, 2);
  assert.equal(find("unknown").length, 0);
});

test("filters combine correctly and sorting uses available data", () => {
  assert.deepEqual(find("", { ...emptyExploreFilters, topic: "Greetings" }).map(ep => ep.id), ["sample-one"]);
  assert.equal(find("", { ...emptyExploreFilters, language: "ja" }).length, 0);
  assert.deepEqual(find("", { ...emptyExploreFilters, series: "sample/family" }).map(ep => ep.id), ["sample-one"]);
  assert.deepEqual(find("", emptyExploreFilters, "Shortest").map(ep => ep.id), ["sample-two", "sample-one"]);
  assert.deepEqual(find("", emptyExploreFilters, "Difficulty").map(ep => ep.id), ["sample-one", "sample-two"]);
});
