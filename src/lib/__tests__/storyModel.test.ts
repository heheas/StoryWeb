import { describe, expect, it } from "vitest";
import { addChildToStory, createEmptyStory, createNarrativeLink, createStoryNode, deleteStoryNode, insertNodeBetween, getAncestorEdgeIds, getAncestorNodeIds, layoutStory, validateStory } from "../storyModel";
import type { StoryDocument } from "../../types";

function baseStory(): StoryDocument {
  const root = createStoryNode("root");
  return { ...createEmptyStory(), rootNodeId: "root", nodes: [root] };
}

describe("story model", () => {
  it("creates a root and valid child branches", () => {
    const story = addChildToStory(baseStory(), "root", "child", "therefore");
    expect(story.nodes).toHaveLength(2);
    expect(story.edges[0]).toMatchObject({ source: "root", target: "child", relationship: "therefore" });
    expect(validateStory(story)).toEqual([]);
  });

  it("supports multiple children with stable sibling ordering", () => {
    let story = addChildToStory(baseStory(), "root", "first", "therefore");
    story = addChildToStory(story, "root", "second", "but");
    expect(story.edges.map((edge) => edge.target)).toEqual(["first", "second"]);
    expect(story.nodes.find((node) => node.id === "first")!.position.x)
      .toBeLessThan(story.nodes.find((node) => node.id === "second")!.position.x);
  });

  it("highlights only the selected node's ancestors", () => {
    let story = addChildToStory(baseStory(), "root", "child", "therefore");
    story = addChildToStory(story, "child", "grandchild", "but");
    expect(getAncestorEdgeIds(story, "grandchild")).toEqual(new Set(["root->child", "child->grandchild"]));
    expect(getAncestorNodeIds(story, "grandchild")).toEqual(new Set(["root", "child", "grandchild"]));
  });

  it("rejects a node with no parent", () => {
    const story = baseStory();
    story.nodes.push(createStoryNode("orphan"));
    expect(validateStory(story)).toContain("Non-root node orphan must have exactly one parent.");
  });

  it("rejects cycles", () => {
    const story: StoryDocument = {
      ...baseStory(),
      nodes: [createStoryNode("root"), createStoryNode("child")],
      edges: [
        { id: "root->child", source: "root", target: "child", relationship: "therefore" },
        { id: "child->root", source: "child", target: "root", relationship: "but" },
      ],
    };
    expect(validateStory(story).some((error) => error.includes("cycles"))).toBe(true);
  });

  it("keeps the root centered over its descendants", () => {
    const story = addChildToStory(baseStory(), "root", "child", "therefore");
    const laidOut = layoutStory(story);
    expect(laidOut.nodes.find((node) => node.id === "root")!.position.y).toBe(0);
    expect(laidOut.nodes.find((node) => node.id === "child")!.position.y).toBeGreaterThan(0);
  });

  it("directs ancestor narrative links according to relationship type", () => {
    const story = addChildToStory(baseStory(), "root", "child", "therefore");
    expect(createNarrativeLink(story, "root", "child", "foreshadowing", "f1"))
      .toMatchObject({ source: "root", target: "child", relationship: "foreshadowing" });
    expect(createNarrativeLink(story, "root", "child", "callback", "c1"))
      .toMatchObject({ source: "child", target: "root", relationship: "callback" });
  });

  it("uses the selected beat as the starting point for unrelated branches", () => {
    let story = addChildToStory(baseStory(), "root", "a", "therefore");
    story = addChildToStory(story, "root", "b", "but");
    expect(createNarrativeLink(story, "a", "b", "foreshadowing", "f1")).toMatchObject({ source: "a", target: "b" });
    expect(createNarrativeLink(story, "a", "b", "callback", "c1")).toMatchObject({ source: "b", target: "a" });
  });

  it("deletes a middle beat and reconnects each child to its parent", () => {
    let story = addChildToStory(baseStory(), "root", "middle", "therefore");
    story = addChildToStory(story, "middle", "child-a", "but");
    story = addChildToStory(story, "middle", "child-b", "therefore");
    story = { ...story, narrativeLinks: [{ id: "n1", source: "root", target: "middle", relationship: "foreshadowing" }] };
    const next = deleteStoryNode(story, "middle");
    expect(next.nodes.map((node) => node.id)).not.toContain("middle");
    expect(next.edges).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "root", target: "child-a", relationship: "but" }),
      expect.objectContaining({ source: "root", target: "child-b", relationship: "therefore" }),
    ]));
    expect(next.narrativeLinks).toEqual([]);
    expect(validateStory(next)).toEqual([]);
  });

  it("inserts a beat between an existing parent and child", () => {
    const story = addChildToStory(baseStory(), "root", "child", "but");
    const next = insertNodeBetween(story, "root->child", "middle", "Inserted beat");
    expect(next.edges).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "root", target: "middle", relationship: "but" }),
      expect.objectContaining({ source: "middle", target: "child", relationship: "but" }),
    ]));
    expect(next.nodes.find((node) => node.id === "middle")?.content).toBe("Inserted beat");
    expect(validateStory(next)).toEqual([]);
  });

  it("rejects duplicate narrative links between the same pair", () => {
    const story = addChildToStory(baseStory(), "root", "child", "therefore");
    const link = createNarrativeLink(story, "root", "child", "foreshadowing", "f1");
    const withLink = { ...story, narrativeLinks: [link] };
    expect(() => createNarrativeLink(withLink, "child", "root", "callback", "c2")).toThrow("A narrative link already exists");
    expect(validateStory({ ...withLink, narrativeLinks: [link, { ...link, id: "f2" }] }))
      .toContain("Duplicate narrative links are not allowed between the same two nodes.");
  });
});
