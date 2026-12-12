export function appAsset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`
}

export const connectivityPath = 'connectivity.json'
export const connectivityMarker = 'bechat-static-v1'
