"use client"

import type React from "react"
import { useState, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { supabase } from "@/lib/supabase"
import { Upload, Plus, Trash2, Users } from "lucide-react"

interface GuestManagementProps {
  eventId: string
  isAdmin: boolean
}

export function GuestManagement({ eventId, isAdmin }: GuestManagementProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: guests = [] } = useQuery({
    queryKey: ["guests", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guests")
        .select(`
          *,
          table_assignments(
            id,
            table_id,
            tables(table_number)
          )
        `)
        .eq("event_id", eventId)
        .order("name")

      if (error) throw error
      return data
    },
    enabled: !!eventId,
  })

  const createGuestMutation = useMutation({
    mutationFn: async (guestData: {
      name: string
      email?: string
      dietary_restrictions?: string
      plus_one: boolean
    }) => {
      const { error } = await supabase.from("guests").insert([{ ...guestData, event_id: eventId }])
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
    },
  })

  const deleteGuestMutation = useMutation({
    mutationFn: async (guestId: string) => {
      const { error } = await supabase.from("guests").delete().eq("id", guestId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
      queryClient.invalidateQueries({ queryKey: ["assignments", eventId] })
    },
  })

  const updateGuestMutation = useMutation({
    mutationFn: async ({ guestId, updatedFields }: { guestId: string; updatedFields: Partial<any> }) => {
      const { error } = await supabase.from("guests").update(updatedFields).eq("id", guestId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
    },
  })

  const uploadGuestsMutation = useMutation({
    mutationFn: async (guestsData: any[]) => {
      const { error } = await supabase
        .from("guests")
        .insert(guestsData.map((guest) => ({ ...guest, event_id: eventId })))
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guests", eventId] })
    },
  })

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const text = await file.text()
    const lines = text.split("\n").filter((line) => line.trim())

    const guestsData = lines
      .slice(1)
      .map((line) => {
        const [name, email, dietary_restrictions, plus_one] = line.split(";")
        return {
          name: name?.trim() || "",
          email: email?.trim() || null,
          dietary_restrictions: dietary_restrictions?.trim() || null,
          plus_one: plus_one?.trim().toLowerCase() === "true" || false,
        }
      })
      .filter((guest) => guest.name)

    if (guestsData.length > 0) {
      uploadGuestsMutation.mutate(guestsData)
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const assignedGuests = guests.filter((guest) => guest.table_assignments)
  const unassignedGuests = guests.filter((guest) => !guest.table_assignments)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Guest Management</h3>
          <p className="text-sm text-gray-600">
            {guests.length} total guests • {assignedGuests.length} assigned • {unassignedGuests.length} unassigned
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4 mr-2" />
              Upload CSV
            </Button>
            <AddGuestDialog onAddGuest={createGuestMutation.mutate} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Unassigned Guests ({unassignedGuests.length})
            </CardTitle>
            <CardDescription>Guests not yet assigned to tables</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {unassignedGuests.map((guest) => (
                <GuestCard
                  key={guest.id}
                  guest={guest}
                  isAdmin={isAdmin}
                  onDelete={() => deleteGuestMutation.mutate(guest.id)}
                  onUpdate={(updatedFields) =>
                    updateGuestMutation.mutate({ guestId: guest.id, updatedFields })
                  }
                />
              ))}
              {unassignedGuests.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">All guests have been assigned to tables</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Assigned Guests ({assignedGuests.length})
            </CardTitle>
            <CardDescription>Guests assigned to tables</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {assignedGuests.map((guest) => (
                <GuestCard
                  key={guest.id}
                  guest={guest}
                  isAdmin={isAdmin}
                  onDelete={() => deleteGuestMutation.mutate(guest.id)}
                  onUpdate={(updatedFields) =>
                    updateGuestMutation.mutate({ guestId: guest.id, updatedFields })
                  }
                  showTable
                />
              ))}
              {assignedGuests.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">No guests assigned yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {guests.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-600 mb-4">No guests added yet</p>
            {isAdmin && (
              <div className="flex justify-center gap-2">
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Guest List
                </Button>
                <AddGuestDialog onAddGuest={createGuestMutation.mutate} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function GuestCard({
  guest,
  isAdmin,
  onDelete,
  onUpdate,
  showTable = false,
}: {
  guest: any
  isAdmin: boolean
  onDelete: () => void
  onUpdate: (fields: Partial<any>) => void
  showTable?: boolean
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedName, setEditedName] = useState(guest.name)

  const handleSave = () => {
    if (editedName.trim() && editedName !== guest.name) {
      onUpdate({ name: editedName.trim() })
    }
    setIsEditing(false)
  }

  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <Button variant="ghost" size="sm" onClick={handleSave}>
                Save
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <span className="font-medium">{guest.name}</span>
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-gray-500"
                  onClick={() => setIsEditing(true)}
                >
                  Edit
                </Button>
              )}
              {guest.plus_one && (
                <Badge variant="secondary" className="text-xs">
                  +1
                </Badge>
              )}
            </>
          )}
        </div>
        {guest.email && <p className="text-xs text-gray-600">{guest.email}</p>}
        {guest.dietary_restrictions && (
          <p className="text-xs text-gray-600">Dietary: {guest.dietary_restrictions}</p>
        )}
        {showTable && guest.table_assignments?.[0] && (
          <Badge variant="outline" className="text-xs mt-1">
            Table {guest.table_assignments[0].tables?.table_number}
          </Badge>
        )}
      </div>
      {isAdmin && !isEditing && (
        <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  )
}

function AddGuestDialog({ onAddGuest }: { onAddGuest: (data: any) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [dietaryRestrictions, setDietaryRestrictions] = useState("")
  const [plusOne, setPlusOne] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onAddGuest({
      name,
      email: email || undefined,
      dietary_restrictions: dietaryRestrictions || undefined,
      plus_one: plusOne,
    })
    setOpen(false)
    setName("")
    setEmail("")
    setDietaryRestrictions("")
    setPlusOne(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Guest
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Guest</DialogTitle>
          <DialogDescription>Add a new guest to your event</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="guest-name">Name *</Label>
            <Input id="guest-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guest-email">Email</Label>
            <Input id="guest-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dietary">Dietary Restrictions</Label>
            <Textarea
              id="dietary"
              value={dietaryRestrictions}
              onChange={(e) => setDietaryRestrictions(e.target.value)}
              placeholder="Any dietary restrictions or allergies"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox id="plus-one" checked={plusOne} onCheckedChange={(checked) => setPlusOne(checked as boolean)} />
            <Label htmlFor="plus-one">Plus One</Label>
          </div>
          <Button type="submit" className="w-full">
            Add Guest
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
