export interface TreeMemberInput {
  id: string;
  fullName: string;
  nickname?: string | null;
  gender?: string | null;
  birthYear?: number | null;
  isLiving: boolean;
  isRootAncestor: boolean;
  generation: number;
  verifiedByElder: boolean;
  parentUnionId?: string | null;
}

export interface TreeUnionInput {
  id: string;
  unionOrder: number;
  label?: string | null;
  partnerAId: string;
  partnerBId?: string | null;
}

export interface PositionedNode {
  member: TreeMemberInput;
  position: [number, number, number];
  roleInUnion: "ROOT" | "LINEAGE" | "PARTNER";
  isNewlyAdded?: boolean;
}

export interface PositionedBranch {
  id: string;
  points: [number, number, number][];
  kind: "SPOUSE_LINK" | "DESCENDANT_BRANCH";
  isNew?: boolean;
}

function deterministicJitter(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 1000) / 1000 - 0.5) * 0.24;
}

export function buildLivingTreeGraph(
  members: TreeMemberInput[],
  unions: TreeUnionInput[],
  newlyAddedIds: Set<string> = new Set()
) {
  const nodes: PositionedNode[] = [];
  const branches: PositionedBranch[] = [];
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const placed = new Set<string>();

  const root =
    members.find((m) => m.isRootAncestor) ??
    [...members].sort((a, b) => a.generation - b.generation)[0];

  if (!root) return { nodes, branches };

  const LEVEL_HEIGHT = 3.5;

  function layoutSubtree(
    memberId: string,
    centerX: number,
    y: number,
    centerZ: number,
    spreadRadius: number,
    baseAngle: number,
    isRoot = false
  ) {
    const member = memberMap.get(memberId);
    if (!member || placed.has(memberId)) return;
    placed.add(memberId);

    nodes.push({
      member,
      position: [centerX, y, centerZ],
      roleInUnion: isRoot ? "ROOT" : "LINEAGE",
      isNewlyAdded: newlyAddedIds.has(member.id),
    });

    const memberUnions = unions
      .filter((u) => u.partnerAId === memberId || u.partnerBId === memberId)
      .sort((a, b) => a.unionOrder - b.unionOrder);

    if (memberUnions.length === 0) return;

    // Spread multiple unions across a wide natural crown arc
    const unionArc = isRoot ? Math.PI * 1.65 : Math.PI * 1.15;
    const unionAngleStep =
      memberUnions.length === 1 ? 0 : unionArc / (memberUnions.length - 1);

    memberUnions.forEach((union, uIdx) => {
      const partnerId =
        union.partnerAId === memberId ? union.partnerBId : union.partnerAId;
      const partner = partnerId ? memberMap.get(partnerId) : undefined;

      const unionOffset =
        memberUnions.length === 1
          ? (uIdx % 2 === 0 ? 1 : -1) * 0.45
          : -unionArc / 2 + uIdx * unionAngleStep;

      const branchAngle = baseAngle + unionOffset + deterministicJitter(union.id);
      const partnerDist = isRoot ? 2.35 : 1.55;

      const partnerX = centerX + Math.cos(branchAngle) * partnerDist;
      const partnerZ = centerZ + Math.sin(branchAngle) * partnerDist;
      const partnerY = y + 0.18;

      if (partner && !placed.has(partner.id)) {
        placed.add(partner.id);
        nodes.push({
          member: partner,
          position: [partnerX, partnerY, partnerZ],
          roleInUnion: "PARTNER",
          isNewlyAdded: newlyAddedIds.has(partner.id),
        });

        branches.push({
          id: `union-${union.id}`,
          points: [
            [centerX, y, centerZ],
            [
              (centerX + partnerX) / 2,
              y + 0.38,
              (centerZ + partnerZ) / 2,
            ],
            [partnerX, partnerY, partnerZ],
          ],
          kind: "SPOUSE_LINK",
          isNew: newlyAddedIds.has(partner.id),
        });
      }

      const children = members
        .filter((m) => m.parentUnionId === union.id)
        .sort((a, b) => a.fullName.localeCompare(b.fullName));

      if (children.length === 0) return;

      const unionMidX = partner ? (centerX + partnerX) / 2 : centerX;
      const unionMidZ = partner ? (centerZ + partnerZ) / 2 : centerZ;

      // Fan siblings out broadly so each child branch forms a distinct canopy limb
      const siblingSpread =
        children.length === 1 ? 0 : Math.min(1.85, 0.75 + children.length * 0.28);

      children.forEach((child, cIdx) => {
        const fanRatio =
          children.length === 1 ? 0 : cIdx / (children.length - 1) - 0.5;
        const childAngle =
          branchAngle + fanRatio * siblingSpread + deterministicJitter(child.id);

        const radiusJitter = 1 + deterministicJitter(`${child.id}-r`) * 0.45;
        const childDist = spreadRadius * radiusJitter;

        const childX = unionMidX + Math.cos(childAngle) * childDist;
        const childZ = unionMidZ + Math.sin(childAngle) * childDist;
        const childY =
          y + LEVEL_HEIGHT + deterministicJitter(`${child.id}-y`) * 1.4;

        // Arching bough control points for a wide natural tree silhouette
        const mid1X = unionMidX + Math.cos(childAngle) * (childDist * 0.35);
        const mid1Z = unionMidZ + Math.sin(childAngle) * (childDist * 0.35);
        const mid1Y = y + LEVEL_HEIGHT * 0.42;

        const mid2X = unionMidX + Math.cos(childAngle) * (childDist * 0.72);
        const mid2Z = unionMidZ + Math.sin(childAngle) * (childDist * 0.72);
        const mid2Y = y + LEVEL_HEIGHT * 0.82;

        branches.push({
          id: `branch-${union.id}-${child.id}`,
          points: [
            [unionMidX, y, unionMidZ],
            [mid1X, mid1Y, mid1Z],
            [mid2X, mid2Y, mid2Z],
            [childX, childY, childZ],
          ],
          kind: "DESCENDANT_BRANCH",
          isNew: newlyAddedIds.has(child.id),
        });

        layoutSubtree(
          child.id,
          childX,
          childY,
          childZ,
          Math.max(spreadRadius * 0.72, 2.3),
          childAngle,
          false
        );
      });
    });
  }

  layoutSubtree(root.id, 0, -2.5, 0, 5.4, 0.2, true);

  return { nodes, branches };
}