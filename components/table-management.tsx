"use client"

import type React from "react"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/supabase"
import { Plus, Trash2, Edit, Crown } from "lucide-react"

interface TableManagementProps {
  eventId: string
  isAdmin: boolean
}

export function TableManagement({ eventId, isAdmin }: TableManagementProps) {
  const queryClient = useQueryClient()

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
            guests(name)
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

  const createTablesMutation = useMutation({
    mutationFn: async (data: {
      count: number
      type: "round" | "rectangular"
      maxSeats: number
    }) => {
      // Get the highest table number for regular tables
      const regularTables = tables.filter((t) => !t.is_presidential)
      const maxTableNumber = regularTables.length > 0 ? Math.max(...regularTables.map((t) => t.table_number)) : 0

      const tablesToCreate = Array.from({ length: data.count }, (_, i) => ({
        event_id: eventId,
        table_number: maxTableNumber + i + 1,
        table_type: data.type,
        max_seats: data.maxSeats,
        is_presidential: false,
      }))

      const { error } = await supabase.from("tables").insert(tablesToCreate)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
    },
  })

  const deleteTableMutation = useMutation({
    mutationFn: async (tableId: string) => {
      const { error } = await supabase.from("tables").delete().eq("id", tableId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
      queryClient.invalidateQueries({ queryKey: ["assignments", eventId] })
    },
  })

  const updateTableMutation = useMutation({
    mutationFn: async (data: {
      tableId: string
      maxSeats?: number
      customName?: string
    }) => {
      const updateData: any = {}
      if (data.maxSeats !== undefined) updateData.max_seats = data.maxSeats
      if (data.customName !== undefined) updateData.custom_name = data.customName || null

      const { error } = await supabase.from("tables").update(updateData).eq("id", data.tableId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
    },
  })

  const createPresidentialTableMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tables").insert([
        {
          event_id: eventId,
          table_number: 0,
          table_type: "rectangular" as const,
          max_seats: 6,
          custom_name: "Presidential Table",
          is_presidential: true,
        },
      ])

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables", eventId] })
    },
  })

  const getTableDisplayName = (table: any) => {
    if (table.custom_name) return table.custom_name
    if (table.is_presidential) return "Presidential Table"
    return `Table ${table.table_number}`
  }

  // Remove the presidential and regular table separation
  const sortedTables = [...tables].sort((a, b) => {
    if (a.is_presidential && !b.is_presidential) return -1
    if (!a.is_presidential && b.is_presidential) return 1
    return a.table_number - b.table_number
  })

  // Remove these lines:
  // const presidentialTables = tables.filter((t) => t.is_presidential)
  // const regularTables = tables.filter((t) => !t.is_presidential)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Table Management</h3>
          <p className="text-sm text-gray-600">Configure tables for your event</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            {sortedTables.filter((t) => t.is_presidential).length === 0 && (
              <Button variant="outline" onClick={() => createPresidentialTableMutation.mutate()}>
                <Crown className="w-4 h-4 mr-2" />
                Add Presidential Table
              </Button>
            )}
            <CreateTablesDialog onCreateTables={createTablesMutation.mutate} />
          </div>
        )}
      </div>

      {/* Single Tables Section - Presidential tables appear first */}
      {sortedTables.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-lg font-semibold">All Tables</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedTables.map((table) => (
              <Card key={table.id} className={table.is_presidential ? "ring-2 ring-yellow-400 bg-yellow-50" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      {table.is_presidential && <Crown className="w-4 h-4 text-yellow-600" />}
                      {getTableDisplayName(table)}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          table.is_presidential ? "secondary" : table.table_type === "round" ? "default" : "secondary"
                        }
                      >
                        {table.is_presidential ? "Presidential" : table.table_type}
                      </Badge>
                      {isAdmin && (
                        <Button variant="ghost" size="sm" onClick={() => deleteTableMutation.mutate(table.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <CardDescription>
                    {table.table_assignments?.length || 0} / {table.max_seats} {table.is_presidential ? "VIP " : ""}
                    seats occupied
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Max Seats:</span>
                      {isAdmin ? (
                        <UpdateSeatsDialog
                          tableId={table.id}
                          currentSeats={table.max_seats}
                          onUpdateSeats={(maxSeats) => updateTableMutation.mutate({ tableId: table.id, maxSeats })}
                        />
                      ) : (
                        <span>{table.max_seats}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Table Name:</span>
                      {isAdmin ? (
                        <UpdateNameDialog
                          tableId={table.id}
                          currentName={
                            table.custom_name ||
                            (table.is_presidential ? "Presidential Table" : `Table ${table.table_number}`)
                          }
                          onUpdateName={(customName) => updateTableMutation.mutate({ tableId: table.id, customName })}
                        />
                      ) : (
                        <span>{getTableDisplayName(table)}</span>
                      )}
                    </div>
                    {table.table_assignments && table.table_assignments.length > 0 && (
                      <div className="text-xs text-gray-600">
                        <p className="font-medium mb-1">{table.is_presidential ? "VIP " : ""}Guests:</p>
                        <ul className="space-y-1">
                          {table.table_assignments.map((assignment: any) => (
                            <li key={assignment.id}>{assignment.guests?.name || "Unknown Guest"}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tables.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-600 mb-4">No tables configured yet</p>
            {isAdmin && (
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={() => createPresidentialTableMutation.mutate()}>
                  <Crown className="w-4 h-4 mr-2" />
                  Add Presidential Table
                </Button>
                <CreateTablesDialog onCreateTables={createTablesMutation.mutate} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function CreateTablesDialog({ onCreateTables }: { onCreateTables: (data: any) => void }) {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(8)
  const [type, setType] = useState<"round" | "rectangular">("round")
  const [maxSeats, setMaxSeats] = useState(8)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onCreateTables({ count, type, maxSeats })
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Tables
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Tables</DialogTitle>
          <DialogDescription>Configure tables for your event</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="table-count">Number of Tables</Label>
            <Input
              id="table-count"
              type="number"
              min="1"
              max="50"
              value={count}
              onChange={(e) => setCount(Number.parseInt(e.target.value))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="table-type">Table Type</Label>
            <Select value={type} onValueChange={(value: "round" | "rectangular") => setType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="round">Round</SelectItem>
                <SelectItem value="rectangular">Rectangular</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="max-seats">Seats per Table</Label>
            <Input
              id="max-seats"
              type="number"
              min="2"
              max="20"
              value={maxSeats}
              onChange={(e) => setMaxSeats(Number.parseInt(e.target.value))}
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Add Tables
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function UpdateSeatsDialog({
  tableId,
  currentSeats,
  onUpdateSeats,
}: {
  tableId: string
  currentSeats: number
  onUpdateSeats: (seats: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [seats, setSeats] = useState(currentSeats)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdateSeats(seats)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Edit className="w-3 h-3 mr-1" />
          {currentSeats}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Table Capacity</DialogTitle>
          <DialogDescription>Change the number of seats for this table</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="seats">Number of Seats</Label>
            <Input
              id="seats"
              type="number"
              min="2"
              max="20"
              value={seats}
              onChange={(e) => setSeats(Number.parseInt(e.target.value))}
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Update Seats
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function UpdateNameDialog({
  tableId,
  currentName,
  onUpdateName,
}: {
  tableId: string
  currentName: string
  onUpdateName: (name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(currentName)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdateName(name.trim())
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Edit className="w-3 h-3 mr-1" />
          {currentName}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Table Name</DialogTitle>
          <DialogDescription>Change the custom name for this table</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="table-name">Table Name</Label>
            <Input
              id="table-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter custom table name"
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Update Name
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
