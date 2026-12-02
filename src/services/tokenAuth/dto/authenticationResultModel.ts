export interface AuthenticationResultModel {
  loginSessionKey: string
  identity: any
}

export interface AuthenticationResultOTPModel {
  accessToken: string
  encryptedAccessToken: string
  expireInSeconds: number
  userId: number
}
