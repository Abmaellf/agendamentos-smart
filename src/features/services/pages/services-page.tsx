import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import { toast } from 'sonner'

import type {
  ServiceOffering,
  ServiceOfferingFilters,
} from '@/@types/service'
import { PageContainer, PageHeader } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import { useGetAppointmentSessionQuery } from '@/features/appointments/api/appointments'

import {
  useCreateServiceOfferingMutation,
  useDeleteServiceOfferingMutation,
  useGetServiceOfferingQuery,
  useGetServiceOfferingsQuery,
  useUpdateServiceOfferingMutation,
} from '../api/services'
import { ServiceDeleteDialog } from '../components/service-delete-dialog'
import { ServiceDetailPanel } from '../components/service-detail-panel'
import { ServiceFormModal } from '../components/service-form-modal'
import { ServiceTable } from '../components/service-table'
import { ServiceTableFilter } from '../components/service-table-filter'
import {
  toServiceOfferingInput,
  type ServiceOfferingFormValues,
} from '../model/service-form-schema'

const PAGE_SIZE = 10

function formFromService(item: ServiceOffering): ServiceOfferingFormValues {
  return {
    name: item.name,
    durationMinutes: String(item.durationMinutes),
    price: item.price,
    capacity: String(item.capacity),
  }
}

function errorData(error: unknown) {
  return (error as {
    data?: { code?: string; message?: string }
  })?.data
}

function messageFrom(error: unknown, fallback: string) {
  const data = errorData(error)

  if (data?.code === 'SERVICE_IN_USE') {
    return 'Não é possível excluir este serviço porque ele possui relações existentes.'
  }

  return data?.message ?? fallback
}

export function ServicesPage() {
  const sessionQuery = useGetAppointmentSessionQuery()
  const session = sessionQuery.data
  const isAdmin = session?.user.role === 'ADMIN'
  const [filters, setFilters] = useState<ServiceOfferingFilters>({})
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteItem, setDeleteItem] = useState<ServiceOffering | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const detailReturnFocus = useRef<HTMLElement | null>(null)
  const modalReturnFocus = useRef<HTMLElement | null>(null)
  const deleteReturnFocus = useRef<HTMLElement | null>(null)

  const services = useGetServiceOfferingsQuery(
    { ...filters, page, size: PAGE_SIZE },
    { skip: sessionQuery.isLoading || !isAdmin },
  )
  const focusedId = editingId ?? selectedId
  const detailQuery = useGetServiceOfferingQuery(focusedId ?? '', {
    skip: !focusedId,
  })
  const [createService, createState] = useCreateServiceOfferingMutation()
  const [updateService, updateState] = useUpdateServiceOfferingMutation()
  const [removeService, removeState] = useDeleteServiceOfferingMutation()

  const items = services.data?.content ?? []
  const selectedListItem = items.find((item) => item.id === selectedId) ?? null
  const selectedItem = selectedId
    ? detailQuery.data ?? selectedListItem
    : null
  const editingItem = editingId
    ? detailQuery.data ?? items.find((item) => item.id === editingId) ?? null
    : null
  const editingInitialValues = useMemo(
    () => (editingItem ? formFromService(editingItem) : undefined),
    [editingItem],
  )
  const isSaving = createState.isLoading || updateState.isLoading

  useEffect(() => {
    if (
      selectedId &&
      services.data &&
      !items.some((item) => item.id === selectedId)
    ) {
      setSelectedId(null)
      setDetailOpen(false)
    }
  }, [items, selectedId, services.data])

  function applyFilters(nextFilters: ServiceOfferingFilters) {
    setFilters(nextFilters)
    setPage(0)
    setSelectedId(null)
    setDetailOpen(false)
  }

  function clearFilters() {
    setFilters({})
    setPage(0)
    setSelectedId(null)
    setDetailOpen(false)
  }

  function selectService(item: ServiceOffering, trigger?: HTMLElement) {
    setSelectedId(item.id)
    detailReturnFocus.current =
      trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null)
    setDetailOpen(true)
  }

  function openCreateModal(event: MouseEvent<HTMLButtonElement>) {
    modalReturnFocus.current = event.currentTarget
    setDetailOpen(false)
    setEditingId(null)
    setModalOpen(true)
  }

  function openEditModal(item: ServiceOffering, trigger: HTMLElement) {
    modalReturnFocus.current = detailOpen
      ? detailReturnFocus.current ?? trigger
      : trigger
    setDetailOpen(false)
    setSelectedId(item.id)
    setEditingId(item.id)
    setModalOpen(true)
  }

  function openDeleteDialog(item: ServiceOffering, trigger: HTMLElement) {
    deleteReturnFocus.current = detailOpen
      ? detailReturnFocus.current ?? trigger
      : trigger
    setDetailOpen(false)
    setDeleteItem(item)
    setDeleteOpen(true)
  }

  function handleDetailOpenChange(open: boolean) {
    setDetailOpen(open)
    if (!open) {
      requestAnimationFrame(() => detailReturnFocus.current?.focus())
    }
  }

  function handleModalOpenChange(open: boolean) {
    setModalOpen(open)
    if (!open) {
      setEditingId(null)
      requestAnimationFrame(() => modalReturnFocus.current?.focus())
    }
  }

  function handleDeleteOpenChange(open: boolean) {
    setDeleteOpen(open)
    if (!open) {
      setDeleteItem(null)
      requestAnimationFrame(() => deleteReturnFocus.current?.focus())
    }
  }

  async function submit(values: ServiceOfferingFormValues) {
    try {
      const data = toServiceOfferingInput(values)

      if (editingId) {
        await updateService({ id: editingId, data }).unwrap()
        toast.success('Serviço atualizado com sucesso.')
      } else {
        await createService(data).unwrap()
        toast.success('Serviço criado com sucesso.')
      }

      handleModalOpenChange(false)
    } catch (error) {
      toast.error(
        messageFrom(
          error,
          'Não foi possível salvar o serviço. Revise os dados e tente novamente.',
        ),
      )
    }
  }

  async function confirmDelete() {
    if (!deleteItem) return

    try {
      await removeService(deleteItem.id).unwrap()
      toast.success('Serviço excluído com sucesso.')
      if (selectedId === deleteItem.id) {
        setSelectedId(null)
      }
      handleDeleteOpenChange(false)
    } catch (error) {
      toast.error(
        messageFrom(
          error,
          'Não foi possível excluir o serviço. Tente novamente.',
        ),
      )
    }
  }

  if (sessionQuery.isLoading) {
    return (
      <main className="p-6" role="status">
        Carregando permissões...
      </main>
    )
  }

  if (sessionQuery.isError || !session) {
    return (
      <main className="p-6" role="alert">
        Não foi possível identificar sua sessão.
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="p-6">
        <h1 className="text-2xl font-bold">Serviços oferecidos</h1>
        <p className="mt-3">
          Somente administradores podem gerenciar serviços oferecidos.
        </p>
      </main>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Serviços oferecidos"
        description="Consulte e configure duração, preço padrão e capacidade dos serviços da clínica."
        actions={
          <Button type="button" onClick={openCreateModal}>
            Novo serviço
          </Button>
        }
      />

      <ServiceTableFilter
        value={filters}
        disabled={services.isFetching}
        onApply={applyFilters}
        onClear={clearFilters}
      />

      {services.isError ? (
        <p role="alert">
          Não foi possível carregar os serviços.{' '}
          <Button type="button" variant="link" onClick={() => services.refetch()}>
            Tentar novamente
          </Button>
        </p>
      ) : null}

      <ServiceTable
        items={items}
        selectedId={selectedId}
        isLoading={services.isLoading}
        isFetching={services.isFetching}
        actionUpdating={removeState.isLoading}
        onSelect={selectService}
        onEdit={openEditModal}
        onDelete={openDeleteDialog}
        pagination={{
          page: services.data?.page ?? page,
          totalPages: services.data?.totalPages ?? 0,
          totalElements: services.data?.totalElements ?? 0,
          last: services.data?.last ?? true,
          disabled: services.isFetching,
          entityLabel: 'serviço(s)',
          onPageChange: (nextPage) => setPage(Math.max(nextPage, 0)),
        }}
      />

      <ServiceDetailPanel
        open={detailOpen}
        item={selectedItem}
        isLoading={detailQuery.isLoading}
        isError={detailQuery.isError}
        actionUpdating={removeState.isLoading}
        onOpenChange={handleDetailOpenChange}
        onEdit={openEditModal}
        onDelete={openDeleteDialog}
      />

      <ServiceFormModal
        open={modalOpen}
        isEditing={Boolean(editingId)}
        initialValues={editingInitialValues}
        isSaving={isSaving}
        detailLoading={Boolean(editingId && detailQuery.isLoading)}
        onOpenChange={handleModalOpenChange}
        onSubmit={(values) => void submit(values)}
      />

      <ServiceDeleteDialog
        open={deleteOpen}
        item={deleteItem}
        isDeleting={removeState.isLoading}
        onOpenChange={handleDeleteOpenChange}
        onConfirm={() => void confirmDelete()}
      />
    </PageContainer>
  )
}
