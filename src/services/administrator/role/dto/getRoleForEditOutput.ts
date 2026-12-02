export interface Role {
  name: string
  displayName: string
  description?: any
  id: number
}

export interface Permission {
  name: string
  displayName: string
  description?: any
  // Diễn giải tiếng Việt của quyền (R40), BE trả về
  descriptionVi?: string
}

export interface GetRoleForEditOutput {
  role: Role
  permissions: Permission[]
  grantedPermissionNames: string[]
}
