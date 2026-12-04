import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { useGetProfileQuery } from '@/api/get-profile'
import { useGetUnitsQuery } from '@/features/appointments/api/appointments'
import { ConfigurableDataTable, type DataTableColumn } from '@/components/data-table'
import { PageContainer, PageHeader } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import {
  useCreateUserMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
  type UserAccount,
} from '../api/users'
import { userErrorMessage } from '../model/user-errors'
import {
  createUserFormSchema,
  editUserFormSchema,
  parseUserForm,
  type UserFormValues,
} from '../model/user-form'

const emptyForm: UserFormValues = { login: '', password: '', unitId: '' }

function UserFormDialog({
  open,
  account,
  units,
  busy,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  account: UserAccount | null
  units: { id: string; name: string }[]
  busy: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: UserFormValues) => void
}) {
  const [form, setForm] = useState<UserFormValues>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setForm(account ? { login: account.login, password: '', unitId: account.unitId } : emptyForm)
    setErrors({})
  }, [account, open])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = (account ? editUserFormSchema : createUserFormSchema).safeParse(form)
    if (!result.success) {
      setErrors(Object.fromEntries(Object.entries(result.error.flatten().fieldErrors).map(([key, messages]) => [key, messages?.[0] ?? 'Revise o campo.'])))
      return
    }
    setErrors({})
    onSubmit(result.data)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{account ? 'Editar usuário' : 'Novo usuário'}</DialogTitle>
          <DialogDescription>
            A conta terá perfil USER e pertencerá à sua clínica e a uma unidade.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-1">
            <Label htmlFor="user-login">Login</Label>
            <Input id="user-login" value={form.login} aria-invalid={Boolean(errors.login)} onChange={(event) => setForm((value) => ({ ...value, login: event.target.value }))} />
            {errors.login ? <p className="text-sm text-destructive">{errors.login}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="user-password">{account ? 'Nova senha (opcional)' : 'Senha inicial'}</Label>
            <Input id="user-password" type="password" autoComplete="new-password" value={form.password} aria-invalid={Boolean(errors.password)} onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))} />
            {errors.password ? <p className="text-sm text-destructive">{errors.password}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="user-unit">Unidade</Label>
            <select id="user-unit" className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={form.unitId} aria-invalid={Boolean(errors.unitId)} onChange={(event) => setForm((value) => ({ ...value, unitId: event.target.value }))}>
              <option value="">Selecione uma unidade</option>
              {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
            </select>
            {errors.unitId ? <p className="text-sm text-destructive">{errors.unitId}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancelar</Button>
            <Button type="submit" disabled={busy || units.length === 0}>{busy ? 'Salvando...' : account ? 'Salvar alterações' : 'Cadastrar usuário'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function UsersPage() {
  const profileQuery = useGetProfileQuery()
  const isAdmin = profileQuery.data?.role === 'ADMIN'
  const usersQuery = useGetUsersQuery(undefined, { skip: !isAdmin })
  const unitsQuery = useGetUnitsQuery(undefined, { skip: !isAdmin })
  const [createUser, createState] = useCreateUserMutation()
  const [updateUser, updateState] = useUpdateUserMutation()
  const [updateStatus, statusState] = useUpdateUserStatusMutation()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [statusId, setStatusId] = useState<string | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)

  const users = usersQuery.data?.users ?? []
  const selected = users.find((item) => item.id === selectedId) ?? null
  const editing = users.find((item) => item.id === editingId) ?? null
  const statusTarget = users.find((item) => item.id === statusId) ?? null
  const filtered = useMemo(() => users.filter((item) => `${item.login} ${item.unitName}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))), [users, search])
  const activeCount = usersQuery.data?.activeCount
  const maxActiveUsers = usersQuery.data?.maxActiveUsers
  const full = activeCount !== undefined && maxActiveUsers !== undefined && activeCount >= maxActiveUsers

  const columns: DataTableColumn<UserAccount>[] = [
    { id: 'login', label: 'Login', render: (item) => <span className="font-medium">{item.login}</span> },
    { id: 'unit', label: 'Unidade', render: (item) => item.unitName },
    { id: 'status', label: 'Situação', render: (item) => <span className={item.active ? 'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800' : 'rounded-full bg-slate-200 px-2 py-1 text-slate-700'}>{item.active ? 'Ativo' : 'Inativo'}</span> },
    { id: 'actions', label: 'Ações', render: (item) => <Button type="button" variant="outline" size="sm" onClick={(event) => { event.stopPropagation(); setSelectedId(item.id); setDetailOpen(true) }}>Detalhes</Button> },
  ]

  function openCreate() {
    setEditingId(null)
    setFormOpen(true)
  }

  function openEdit(item: UserAccount) {
    setDetailOpen(false)
    setEditingId(item.id)
    setFormOpen(true)
  }

  function openStatus(item: UserAccount) {
    setDetailOpen(false)
    setStatusId(item.id)
    setStatusOpen(true)
  }

  async function save(values: UserFormValues) {
    try {
      if (editing) {
        await updateUser({ id: editing.id, data: parseUserForm(values, true) }).unwrap()
        toast.success('Usuário atualizado com sucesso.')
      } else {
        await createUser(parseUserForm(values, false)).unwrap()
        toast.success('Usuário cadastrado com sucesso.')
      }
      setFormOpen(false)
      setEditingId(null)
    } catch (error) {
      toast.error(userErrorMessage(error, editing ? 'update' : 'create'))
    }
  }

  async function confirmStatus() {
    if (!statusTarget) return
    try {
      await updateStatus({ id: statusTarget.id, active: !statusTarget.active }).unwrap()
      toast.success(statusTarget.active ? 'Usuário desativado.' : 'Usuário reativado.')
      setStatusOpen(false)
      setStatusId(null)
    } catch (error) {
      toast.error(userErrorMessage(error, 'status'))
    }
  }

  if (profileQuery.isLoading) return <PageContainer><p role="status">Verificando acesso...</p></PageContainer>
  if (!isAdmin) return <PageContainer><p role="alert">Somente administradores podem gerenciar usuários.</p></PageContainer>

  return (
    <PageContainer>
      <PageHeader title="Usuários" description="Gerencie as contas básicas da sua clínica." actions={<Button type="button" onClick={openCreate} disabled={full || usersQuery.isLoading || usersQuery.isError || unitsQuery.isLoading || unitsQuery.isError}>Novo usuário</Button>} />
      {usersQuery.data ? (
        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Usuários USER ativos</p>
          <p className="text-2xl font-semibold" aria-label={`Usuários ativos: ${activeCount} de ${maxActiveUsers}`}>{activeCount} de {maxActiveUsers}</p>
          {full ? <p className="text-sm text-amber-700">O limite de usuários ativos da clínica foi atingido.</p> : null}
        </div>
      ) : null}
      <form aria-label="Filtrar usuários" className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()) }}>
        <Label htmlFor="user-search" className="sr-only">Buscar por login ou unidade</Label>
        <Input id="user-search" placeholder="Buscar por login ou unidade" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="max-w-sm bg-white" />
        <Button type="submit" variant="outline">Filtrar</Button>
        <Button type="button" variant="ghost" onClick={() => { setSearchInput(''); setSearch('') }}>Limpar</Button>
      </form>
      {usersQuery.isError ? (
        <div role="alert" className="rounded-xl border bg-white p-5">
          <p>{userErrorMessage(usersQuery.error, 'list')}</p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => void usersQuery.refetch()}>Tentar novamente</Button>
        </div>
      ) : null}
      {unitsQuery.isError ? <p role="alert">Não foi possível carregar as unidades disponíveis.</p> : null}
      {!usersQuery.isError ? <ConfigurableDataTable rows={filtered} columns={columns} rowKey={(item) => item.id} ariaLabel="Usuários básicos da clínica" emptyTitle={search ? 'Nenhum usuário corresponde ao filtro.' : 'Nenhum usuário encontrado.'} isLoading={usersQuery.isLoading} isFetching={usersQuery.isFetching} onRowSelect={(item) => { setSelectedId(item.id); setDetailOpen(true) }} getRowLabel={(item) => `Detalhes de ${item.login}`} /> : null}

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{selected?.login ?? 'Usuário'}</DialogTitle><DialogDescription>Detalhes da conta básica.</DialogDescription></DialogHeader>
          {selected ? <dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Perfil</dt><dd>USER</dd></div><div><dt className="text-muted-foreground">Unidade</dt><dd>{selected.unitName}</dd></div><div><dt className="text-muted-foreground">Situação</dt><dd>{selected.active ? 'Ativo' : 'Inativo'}</dd></div></dl> : null}
          <DialogFooter><Button type="button" variant="outline" onClick={() => setDetailOpen(false)}>Fechar</Button>{selected ? <><Button type="button" variant="outline" onClick={() => openEdit(selected)}>Editar usuário</Button><Button type="button" onClick={() => openStatus(selected)} disabled={!selected.active && full}>{selected.active ? 'Desativar' : 'Reativar'}</Button></> : null}</DialogFooter>
        </DialogContent>
      </Dialog>

      <UserFormDialog open={formOpen} account={editing} units={unitsQuery.data ?? []} busy={createState.isLoading || updateState.isLoading} onOpenChange={(open) => { setFormOpen(open); if (!open) setEditingId(null) }} onSubmit={(values) => void save(values)} />

      <Dialog open={statusOpen} onOpenChange={(open) => { setStatusOpen(open); if (!open) setStatusId(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{statusTarget?.active ? 'Desativar usuário' : 'Reativar usuário'}</DialogTitle><DialogDescription>Confirme a alteração da conta. Usuários inativos não podem entrar nem usar sessões anteriores.</DialogDescription></DialogHeader>
          <p>Confirma {statusTarget?.active ? 'a desativação' : 'a reativação'} de <strong>{statusTarget?.login}</strong>?</p>
          <DialogFooter><Button type="button" variant="outline" disabled={statusState.isLoading} onClick={() => setStatusOpen(false)}>Cancelar</Button><Button type="button" disabled={statusState.isLoading || (!statusTarget?.active && full)} onClick={() => void confirmStatus()}>{statusState.isLoading ? 'Salvando...' : statusTarget?.active ? 'Desativar usuário' : 'Reativar usuário'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
