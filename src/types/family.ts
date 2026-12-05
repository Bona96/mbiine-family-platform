//tree-layout.ts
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

// add relative drawer
export interface AddRelativeDrawerProps {
  open: boolean;
  anchorMember: TreeMemberInput | null;
  allMembers: TreeMemberInput[];
  unions: TreeUnionInput[];
  onClose: () => void;
  onMemberCreated: (createdMember: {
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
    createdUnionId?: string | null;
  }) => void;
}

export type RelationChoice =
  | "SON_OF"
  | "DAUGHTER_OF"
  | "CHILD_OF"
  | "SPOUSE_OF"
  | "PARENT_OF";

export interface DirectoryMemberDto {
  id: string;
  fullName: string;
  nickname: string | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  birthYear: number | null;
  isLiving: boolean;
  isRootAncestor: boolean;
  generation: number;
  branchOrder: number;
  bio: string | null;
  verifiedByElder: boolean;
  parents: string[];
  spouses: string[];
  childrenCount: number;
  storiesCount: number;
  portalAccount: {
    email: string | null;
    role: string;
    status: string;
  } | null;
}