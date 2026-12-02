export interface GetAllPermissionsOutput {
  name: string
  displayName: string
  description?: string
  // Diễn giải tiếng Việt của quyền (R40), BE trả về
  descriptionVi?: string
  parentName: string
  id?: number
}
