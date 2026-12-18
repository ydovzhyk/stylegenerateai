import { instance } from './instance'

export async function axiosGetGenerationLoad() {
  const { data } = await instance.get('/generation-load', {
    params: { _ts: Date.now() },
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  })
  return data
}
