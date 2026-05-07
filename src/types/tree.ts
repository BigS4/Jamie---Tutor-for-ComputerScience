export type TreeNode = {
  id: string;
  value: string;
  leftId: string | null;
  rightId: string | null;
  x: number;
  y: number;
};

export type TreeState = {
  nodes: Record<string, TreeNode>;
  rootId: string | null;
};

export type CodeMode = 'csharp' | 'java' | 'pseudocode';
