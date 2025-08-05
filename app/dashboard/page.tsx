"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useAuth } from "@/hooks/use-auth"
import { supabase } from "@/lib/supabase"
import { signOut } from "@/lib/auth"
import { Plus, LogOut } from "lucide-react"
import { TableManagement } from "@/components/table-management"
import { GuestManagement } from "@/components/guest-management"
import { EnhancedSeatingChart } from "@/components/enhanced-seating-chart"

export default function DashboardPage() {
  const { user, loading, isAdmin } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [selectedEventId, setSelectedEventId] = useState<string>("")

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  const { data: events = [] } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").order("created_at", { ascending: false })

      if (error) throw error
      return data
    },
    enabled: !!user,
  })

  const createEventMutation = useMutation({
    mutationFn: async (eventData: { name: string; date?: string; venue?: string }) => {
      const { data, error } = await supabase
        .from("events")
        .insert([{ ...eventData, created_by: user?.id }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] })
    },
  })

  const handleSignOut = async () => {
    await signOut()
    router.push("/login")
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!user) {
    return null
  }

  const selectedEvent = events.find((event) => event.id === selectedEventId)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Wedding Table Assignment</h1>
              <p className="text-sm text-gray-600">
                Welcome, {user.email} {isAdmin && <Badge variant="secondary">Admin</Badge>}
              </p>
            </div>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!selectedEventId ? (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Select an Event</h2>
              {isAdmin && <CreateEventDialog onCreateEvent={createEventMutation.mutate} />}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {events.map((event) => (
                <Card
                  key={event.id}
                  className="cursor-pointer transition-colors hover:bg-gray-50"
                  onClick={() => setSelectedEventId(event.id)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{event.name}</CardTitle>
                    <CardDescription>
                      {event.date && new Date(event.date).toLocaleDateString()}
                      {event.venue && ` • ${event.venue}`}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>

            {events.length === 0 && (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-gray-600 mb-4">No events created yet</p>
                  {isAdmin && <CreateEventDialog onCreateEvent={createEventMutation.mutate} />}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Tabs defaultValue="seating" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="seating">Seating Chart</TabsTrigger>
              <TabsTrigger value="tables">Tables</TabsTrigger>
              <TabsTrigger value="guests">Guests</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="seating" className="mt-6">
              <EnhancedSeatingChart
                eventId={selectedEventId}
                eventName={selectedEvent?.name || "Event"}
                isAdmin={isAdmin}
              />
            </TabsContent>

            <TabsContent value="tables" className="mt-6">
              <TableManagement eventId={selectedEventId} isAdmin={isAdmin} />
            </TabsContent>

            <TabsContent value="guests" className="mt-6">
              <GuestManagement eventId={selectedEventId} isAdmin={isAdmin} />
            </TabsContent>

            <TabsContent value="settings" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Event Settings</CardTitle>
                  <CardDescription>Configure your event settings</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Button variant="outline" onClick={() => setSelectedEventId("")}>
                      ← Back to Event Selection
                    </Button>
                    <p className="text-sm text-gray-600">Additional settings coming soon...</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  )
}

function CreateEventDialog({ onCreateEvent }: { onCreateEvent: (data: any) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [date, setDate] = useState("")
  const [venue, setVenue] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onCreateEvent({ name, date: date || undefined, venue: venue || undefined })
    setOpen(false)
    setName("")
    setDate("")
    setVenue("")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          New Event
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Event</DialogTitle>
          <DialogDescription>Add a new wedding event to manage seating arrangements.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="event-name">Event Name</Label>
            <Input
              id="event-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sarah & John's Wedding"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-date">Date</Label>
            <Input id="event-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-venue">Venue</Label>
            <Input
              id="event-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Grand Ballroom"
            />
          </div>
          <Button type="submit" className="w-full">
            Create Event
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
