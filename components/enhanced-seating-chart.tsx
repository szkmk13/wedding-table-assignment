"use client"

import type React from "react"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { supabase } from "@/lib/supabase"
import { Users, Table, GripVertical } from "lucide-react"
import { EnhancedVisualTable } from "./enhanced-visual-table"

interface SeatingChartProps {
  eventId: string
  isAdmin: boolean
}

interface DraggedGuest {
  id: string
  name: string
  plus_one: boolean
  dietary_restrictions?: string
  fromTableId?: string
  assignmentId?: string
  seatPosition?: number
}

export function EnhancedSeatingChart({ eventId, isAdmin }: SeatingChartProps) {
  const queryClient = useQueryClient()
  const [selectedGuestId, setSelectedGuestId] = useState<string>("")
  const [selectedTableId, setSelectedTableId] = useState<string>("")
  const [selectedSeatPosition, setSelectedSeatPosition] = useState<string>("")
  const [draggedGuest, setDraggedGuest] = useState<DraggedGuest | null>(null)
  const [dragOverTable, setDragOverTable] = useState<string>("")
  const [dragOverSeat, setDragOverSeat] = useState<number | null>(null)

  const { data: tables = [] } = useQuery({
    queryKey: ["tables", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tables")
        .select(`
          *,
          table_assignments(
            id,
            guest_id,
            seat_position,
            guests(id, name, plus_one, dietary_restrictions)
          )
        `)
        .eq("event_id", eventId)
        .order("is_presidential", { ascending: false })
        .order("table_number")

      if (error) throw error
      return data
    },
    enabled: !!eventId,
  })

  const { data: unassignedGuests = [] } = useQuery({
    queryKey: ["unassigned-guests", eventId],
    queryFn: async () => {
      const { data: allGuests, error: guestsError } = await supabase
        .from("guests")
        .select("*")
        .eq("event_id", eventId)
        .order("name")

      if (guestsError) throw guestsError

      const { data: assignments, error: assignmentsError } = await supabase.from("table_assignments").select("guest_id")

      if (assignmentsError) throw assignmentsError

      const assignedGuestIds = new Set(assignments.map((a) => a.guest_id))
      return allGuests.filter((guest) => !assignedGuestIds.has(guest.id))
    },
    enabled: !!eventId,
  })

  const assignGuestMutation = useMutation({
    mutationFn: async (data: { guestId: string; tableId: string; seatPosition?: number }) => {
      // First, remove any existing assignment
      await supabase.from("table_assignments").delete().eq("guest_id", data.guestId)

      // Find next available seat if not specified
      let seatPosition = data.seatPosition
      if (!seatPosition) {
        const table = tables.find((t) => t.id === data.tableId)
        if (table) {
          const occupiedSeats = new Set(table.table_assignments?.map((a) => a.seat_position) || [])
          for (let i = 1; i <= table.max_seats; i++) {
            if (!occupiedSeats.has(i)) {
              seatPosition = i
              break
            }
          }
        }
      }

      if (!seatPosition) {
        throw new Error("No available seats")
      }

      // Then create new assignment with seat position
      const { error } = await supabase
        .from("table_assignments")
        .insert([{ guest_id: data.guestId, table_id: data.tableId, seat_position: seatPosition }])

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
      queryClient.invalidateQueries({ queryKey: ["unassigned-guests", eventId] })
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
      setSelectedGuestId("")
      setSelectedTableId("")
      setSelectedSeatPosition("")
    },
  })

  const removeAssignmentMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase.from("table_assignments").delete().eq("id", assignmentId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
      queryClient.invalidateQueries({ queryKey: ["unassigned-guests", eventId] })
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
    },
  })

  const updateTableNameMutation = useMutation({
    mutationFn: async (data: { tableId: string; customName: string }) => {
      const { error } = await supabase
        .from("tables")
        .update({ custom_name: data.customName || null })
        .eq("id", data.tableId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
    },
  })

  const handleAssignGuest = () => {
    if (selectedGuestId && selectedTableId) {
      assignGuestMutation.mutate({
        guestId: selectedGuestId,
        tableId: selectedTableId,
        seatPosition: selectedSeatPosition ? Number.parseInt(selectedSeatPosition) : undefined,
      })
    }
  }

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, guest: DraggedGuest) => {
    if (!isAdmin) return
    setDraggedGuest(guest)
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/html", e.currentTarget.outerHTML)
    e.currentTarget.style.opacity = "0.5"
  }

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.style.opacity = "1"
    setDraggedGuest(null)
    setDragOverTable("")
    setDragOverSeat(null)
  }

  const handleDragOver = (e: React.DragEvent, tableId: string, seatPosition?: number) => {
    if (!isAdmin || !draggedGuest) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverTable(tableId)
    setDragOverSeat(seatPosition || null)
  }

  const handleDragLeave = () => {
    setDragOverTable("")
    setDragOverSeat(null)
  }

const handleDrop = async (e: React.DragEvent, tableId: string, seatPosition?: number) => {
  e.preventDefault()
  if (!isAdmin || !draggedGuest) return

  const table = tables.find((t) => t.id === tableId)
  if (!table) return

  const currentOccupancy = table.table_assignments?.length || 0
  const isTableFull = currentOccupancy >= table.max_seats

  const resetDragState = () => {
    setDragOverTable("")
    setDragOverSeat(null)
  }
  console.log(draggedGuest,tableId,seatPosition)
  if (!seatPosition && draggedGuest.fromTableId === tableId) {
    resetDragState()
    return
  }

  // If dropped on a specific seat
  if (typeof seatPosition === "number") {
    const existingAssignment = table.table_assignments?.find(
      (a) => a.seat_position === seatPosition
    )

    if (existingAssignment) {
      // If it's the same guest, do nothing
      if (existingAssignment.guest_id === draggedGuest.id) {
        resetDragState()
        return
      }

      // Swap guests
      const fromTableId = draggedGuest.fromTableId
      const fromSeat = draggedGuest.seatPosition
      const toGuestId = existingAssignment.guest_id

      // Remove both assignments first (atomicity would be better on backend)
      if (draggedGuest.assignmentId) {
        await removeAssignmentMutation.mutateAsync(draggedGuest.assignmentId)
      }
      await removeAssignmentMutation.mutateAsync(existingAssignment.id)

      // Assign dragged guest to the occupied seat
      await assignGuestMutation.mutateAsync({
        guestId: draggedGuest.id,
        tableId,
        seatPosition,
      })

      // Assign the displaced guest to the original spot (if it exists)
      if (fromTableId && typeof fromSeat === "number") {
        await assignGuestMutation.mutateAsync({
          guestId: toGuestId,
          tableId: fromTableId,
          seatPosition: fromSeat,
        })
      }
    } else {
      // Seat is empty — assign directly
      if (draggedGuest.assignmentId) {
        await removeAssignmentMutation.mutateAsync(draggedGuest.assignmentId)
      }

      await assignGuestMutation.mutateAsync({
        guestId: draggedGuest.id,
        tableId,
        seatPosition,
      })
    }
  } else {
    // Dropped on table (no seatPosition specified)
    if (isTableFull) {
      resetDragState()
      return
    }

    if (draggedGuest.assignmentId) {
      await removeAssignmentMutation.mutateAsync(draggedGuest.assignmentId)
    }

    await assignGuestMutation.mutateAsync({
      guestId: draggedGuest.id,
      tableId,
      seatPosition: undefined, // or assign random available seat on backend
    })
  }

  resetDragState()
}


  const handleUnassignedDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (!isAdmin || !draggedGuest || !draggedGuest.assignmentId) return

    removeAssignmentMutation.mutate(draggedGuest.assignmentId)
    setDragOverTable("")
    setDragOverSeat(null)
  }

  const totalGuests = tables.reduce((sum, table) => sum + (table.table_assignments?.length || 0), 0)
  const totalCapacity = tables.reduce((sum, table) => sum + table.max_seats, 0)

  const selectedTable = tables.find((t) => t.id === selectedTableId)
  const availableSeats = selectedTable
    ? Array.from({ length: selectedTable.max_seats }, (_, i) => i + 1).filter(
        (seatNum) => !selectedTable.table_assignments?.some((a) => a.seat_position === seatNum),
      )
    : []

  const sortedTables = [...tables].sort((a, b) => {
    if (a.is_presidential && !b.is_presidential) return -1
    if (!a.is_presidential && b.is_presidential) return 1
    return a.table_number - b.table_number
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Enhanced Seating Chart</h3>
          <p className="text-sm text-gray-600">
            {totalGuests} / {totalCapacity} seats filled • {unassignedGuests.length} unassigned guests
            {isAdmin && <span className="ml-2 text-blue-600">• Drag guests to specific seats</span>}
          </p>
        </div>
      </div>

      {isAdmin && unassignedGuests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Precise Seat Assignment</CardTitle>
            <CardDescription>Assign guests to specific seats at tables</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Select value={selectedGuestId} onValueChange={setSelectedGuestId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select guest" />
                  </SelectTrigger>
                  <SelectContent>
                    {unassignedGuests.map((guest) => (
                      <SelectItem key={guest.id} value={guest.id}>
                        {guest.name} {guest.plus_one && "(+1)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select value={selectedTableId} onValueChange={setSelectedTableId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables
                      .filter((table) => (table.table_assignments?.length || 0) < table.max_seats)
                      .map((table) => (
                        <SelectItem key={table.id} value={table.id}>
                          {table.custom_name ||
                            (table.is_presidential ? "Presidential Table" : `Table ${table.table_number}`)}{" "}
                          ({table.table_assignments?.length || 0}/{table.max_seats})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select
                  value={selectedSeatPosition}
                  onValueChange={setSelectedSeatPosition}
                  disabled={!selectedTableId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select seat" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSeats.map((seatNum) => (
                      <SelectItem key={seatNum} value={seatNum.toString()}>
                        Seat {seatNum}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAssignGuest} disabled={!selectedGuestId || !selectedTableId}>
                Assign to Seat
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {unassignedGuests.length > 0 && (
        <Card
          className={`${dragOverTable === "unassigned" ? "ring-2 ring-red-500 bg-red-50" : ""}`}
          onDragOver={(e) => {
            if (isAdmin && draggedGuest?.assignmentId) {
              e.preventDefault()
              setDragOverTable("unassigned")
            }
          }}
          onDragLeave={handleDragLeave}
          onDrop={handleUnassignedDrop}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Unassigned Guests ({unassignedGuests.length})
              {isAdmin && <span className="text-sm font-normal text-gray-600">• Drag to assign to specific seats</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2">
              {unassignedGuests.map((guest) => (
                <div
                  key={guest.id}
                  className={`flex items-center gap-2 p-2 border rounded transition-colors ${
                    isAdmin ? "cursor-move hover:bg-gray-50" : ""
                  }`}
                  draggable={isAdmin}
                  onDragStart={(e) =>
                    isAdmin &&
                    handleDragStart(e, {
                      id: guest.id,
                      name: guest.name,
                      plus_one: guest.plus_one,
                      dietary_restrictions: guest.dietary_restrictions,
                    })
                  }
                  onDragEnd={handleDragEnd}
                >
                  {isAdmin && <GripVertical className="w-3 h-3 text-gray-400" />}
                  <span className="text-sm font-medium">{guest.name}</span>
                  {guest.plus_one && (
                    <Badge variant="secondary" className="text-xs">
                      +1
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {/* Single Tables Section - Presidential tables appear first */}
      {sortedTables.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-lg font-semibold">Tables</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedTables.map((table) => (
              <EnhancedVisualTable
                key={table.id}
                table={table}
                isAdmin={isAdmin}
                onRemoveAssignment={(assignmentId) => removeAssignmentMutation.mutate(assignmentId)}
                onUpdateTableName={(tableId, customName) => updateTableNameMutation.mutate({ tableId, customName })}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                dragOverSeat={dragOverTable === table.id ? dragOverSeat : undefined}
                isDragOver={dragOverTable === table.id}
              />
            ))}
          </div>
        </div>
      )}

      {tables.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Table className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">No tables configured</p>
            <p className="text-sm text-gray-500">Add tables in the Tables tab to start seating arrangements</p>
          </CardContent>
        </Card>
      )}


    </div>
  )
}
