import { useWebMCP, type UseWebMCPOptions } from '@vueuse/core'
import { onScopeDispose, type Ref } from 'vue'

const registrations = new Map<string, Readonly<Ref<boolean>>>()

export function useStorybookTool<Args, Result>(options: UseWebMCPOptions<Args, Result> & { name: string }) {
  const { isRegistered } = useWebMCP(options)
  registrations.set(options.name, isRegistered)
  onScopeDispose(() => {
    if (registrations.get(options.name) === isRegistered) registrations.delete(options.name)
  })
}

export function isRegisteredStorybookTool(name: string) {
  return registrations.get(name)?.value === true
}
