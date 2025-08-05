"use client"

import type React from "react"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { supabase } from "@/lib/supabase"
import { Users, Table, ArrowRight, GripVertical } from "lucide-react"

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
}

export function SeatingChart({ eventId, isAdmin }: SeatingChartProps) {
  const queryClient = useQueryClient()
  const [selectedGuestId, setSelectedGuestId] = useState<string>("")
  const [selectedTableId, setSelectedTableId] = useState<string>("")
  const [draggedGuest, setDraggedGuest] = useState<DraggedGuest | null>(null)
  const [dragOverTable, setDragOverTable] = useState<string>("")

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
            guests(id, name, plus_one, dietary_restrictions)
          )
        `)
        .eq("event_id", eventId)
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
    mutationFn: async (data: { guestId: string; tableId: string }) => {
      // First, remove any existing assignment
      await supabase.from("table_assignments").delete().eq("guest_id", data.guestId)

      // Then create new assignment
      const { error } = await supabase
        .from("table_assignments")
        .insert([{ guest_id: data.guestId, table_id: data.tableId }])

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
      queryClient.invalidateQueries({ queryKey: ["unassigned-guests", eventId] })
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
      setSelectedGuestId("")
      setSelectedTableId("")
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

  const handleAssignGuest = () => {
    if (selectedGuestId && selectedTableId) {
      assignGuestMutation.mutate({ guestId: selectedGuestId, tableId: selectedTableId })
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
  }

  const handleDragOver = (e: React.DragEvent, tableId: string) => {
    if (!isAdmin || !draggedGuest) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverTable(tableId)
  }

  const handleDragLeave = () => {
    setDragOverTable("")
  }

  const handleDrop = (e: React.DragEvent, tableId: string) => {
    e.preventDefault()
    if (!isAdmin || !draggedGuest) return

    const table = tables.find((t) => t.id === tableId)
    if (!table) return

    const currentOccupancy = table.table_assignments?.length || 0
    if (currentOccupancy >= table.max_seats) {
      alert("This table is full!")
      setDragOverTable("")
      return
    }

    // If moving from another table, remove the old assignment first
    if (draggedGuest.assignmentId) {
      removeAssignmentMutation.mutate(draggedGuest.assignmentId)
    }

    // Assign to new table
    assignGuestMutation.mutate({ guestId: draggedGuest.id, tableId })
    setDragOverTable("")
  }

  const handleUnassignedDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (!isAdmin || !draggedGuest || !draggedGuest.assignmentId) return

    removeAssignmentMutation.mutate(draggedGuest.assignmentId)
    setDragOverTable("")
  }

  const totalGuests = tables.reduce((sum, table) => sum + (table.table_assignments?.length || 0), 0)
  const totalCapacity = tables.reduce((sum, table) => sum + table.max_seats, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Seating Chart</h3>
          <p className="text-sm text-gray-600">
            {totalGuests} / {totalCapacity} seats filled • {unassignedGuests.length} unassigned guests
            {isAdmin && <span className="ml-2 text-blue-600">• Drag guests to assign tables</span>}
          </p>
        </div>
      </div>

      {isAdmin && unassignedGuests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Assignment</CardTitle>
            <CardDescription>Assign guests to tables or drag them directly</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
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
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <div className="flex-1">
                <Select value={selectedTableId} onValueChange={setSelectedTableId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables
                      .filter((table) => (table.table_assignments?.length || 0) < table.max_seats)
                      .map((table) => (
                        <SelectItem key={table.id} value={table.id}>
                          Table {table.table_number} ({table.table_assignments?.length || 0}/{table.max_seats})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAssignGuest} disabled={!selectedGuestId || !selectedTableId}>
                Assign
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((table) => {
          const assignments = table.table_assignments || []
          const availableSeats = table.max_seats - assignments.length
          const isFullyBooked = availableSeats === 0
          const isDragOver = dragOverTable === table.id

          return (
            <Card
              key={table.id}
              className={`transition-all duration-200 ${isFullyBooked ? "bg-gray-50" : ""} ${
                isDragOver ? "ring-2 ring-blue-500 bg-blue-50" : ""
              } ${isAdmin && draggedGuest && !isFullyBooked ? "border-dashed border-2 border-gray-300" : ""}`}
              onDragOver={(e) => handleDragOver(e, table.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, table.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div
                      className={`w-4 h-4 rounded-full ${
                        table.table_type === "round" ? "bg-blue-500" : "bg-green-500"
                      }`}
                    />
                    Table {table.table_number}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={table.table_type === "round" ? "default" : "secondary"}>{table.table_type}</Badge>
                    <Badge variant={isFullyBooked ? "destructive" : "outline"}>
                      {assignments.length}/{table.max_seats}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 min-h-[120px]">
                  {assignments.length > 0 ? (
                    <div className="space-y-2">
                      {assignments.map((assignment: any) => (
                        <div
                          key={assignment.id}
                          className={`flex items-center justify-between text-sm p-2 rounded border transition-colors ${
                            isAdmin ? "cursor-move hover:bg-gray-50" : ""
                          }`}
                          draggable={isAdmin}
                          onDragStart={(e) =>
                            isAdmin &&
                            handleDragStart(e, {
                              id: assignment.guests?.id,
                              name: assignment.guests?.name,
                              plus_one: assignment.guests?.plus_one,
                              dietary_restrictions: assignment.guests?.dietary_restrictions,
                              fromTableId: table.id,
                              assignmentId: assignment.id,
                            })
                          }
                          onDragEnd={handleDragEnd}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              {isAdmin && <GripVertical className="w-3 h-3 text-gray-400" />}
                              <span className="font-medium">{assignment.guests?.name}</span>
                              {assignment.guests?.plus_one && (
                                <Badge variant="secondary" className="text-xs">
                                  +1
                                </Badge>
                              )}
                            </div>
                            {assignment.guests?.dietary_restrictions && (
                              <p className="text-xs text-gray-600 mt-1 ml-5">
                                {assignment.guests.dietary_restrictions}
                              </p>
                            )}
                          </div>
                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeAssignmentMutation.mutate(assignment.id)}
                              className="text-red-600 hover:text-red-700 ml-2"
                            >
                              ×
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Table className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                      <p className="text-sm text-gray-500">{isAdmin ? "Drop guests here" : "No guests assigned"}</p>
                    </div>
                  )}

                  {availableSeats > 0 && (
                    <div className="text-xs text-gray-600 pt-2 border-t">
                      {availableSeats} seat{availableSeats !== 1 ? "s" : ""} available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {tables.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Table className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 mb-2">No tables configured</p>
            <p className="text-sm text-gray-500">Add tables in the Tables tab to start seating arrangements</p>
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
              {isAdmin && <span className="text-sm font-normal text-gray-600">• Drag to assign</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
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
    </div>
  )
}
