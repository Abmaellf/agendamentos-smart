import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { usePlatformSignInMutation } from '@/api/platform-sign-in'
import { BrandLogo } from '@/components/auth/brand-logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SignInFormValues } from '@/@types/auth'

export function PlatformSignIn() {
  const navigate = useNavigate()
  const loginRef = useRef<HTMLInputElement | null>(null)
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<SignInFormValues>()
  const [authenticate] = usePlatformSignInMutation()
  const loginField = register('login')

  useEffect(() => loginRef.current?.focus(), [])

  async function submit(data: SignInFormValues) {
    try {
      await authenticate(data).unwrap()
      navigate('/platform/clinic-settings', { replace: true })
      toast.success('Acesso global conectado')
    } catch {
      toast.error('Credenciais globais inválidas')
    }
  }

  return (
    <div className="flex flex-col items-center">
      <BrandLogo compact className="mb-7" />
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-[-0.04em] text-[#064b3d] sm:text-4xl">Acesso da plataforma</h1>
        <p className="mt-2 text-base text-[#315d58] sm:text-lg">Entre com sua conta SUPER_ADMIN_GLOBAL</p>
      </div>
      <form onSubmit={handleSubmit(submit)} className="mt-9 w-full space-y-5">
        <div className="space-y-2"><Label htmlFor="platform-login">Login</Label><Input id="platform-login" autoComplete="username" {...loginField} ref={(element) => { loginField.ref(element); loginRef.current = element }} /></div>
        <div className="space-y-2"><Label htmlFor="platform-password">Senha</Label><Input id="platform-password" type="password" autoComplete="current-password" {...register('password')} /></div>
        <Button disabled={isSubmitting} type="submit" className="h-14 w-full rounded-2xl bg-[#087344] text-white">{isSubmitting ? 'Conectando…' : 'Acessar plataforma'}</Button>
      </form>
    </div>
  )
}
