export interface ApprovedTarget {
  label: string
  origin: string
  approvalReference: string
  // Enable only for a dedicated origin verified to have no authentication or cookies.
  webSocket: boolean
}

// Add an origin only after reviewing product eligibility and receiving owner approval.
export const approvedTargets: readonly ApprovedTarget[] = []
