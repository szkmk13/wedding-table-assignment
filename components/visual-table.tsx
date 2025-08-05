"use client"

import type React from "react"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { GripVertical, User } from "lucide-react"

interface Guest {
  id: string
  name: string
  plus_one: boolean
  dietary_restrictions?: string
}

interface TableAssignment {
  id: string
  guest_id: string
  seat_position: number
  guests: Guest
}

interface VisualTableProps {
  table: {
    id: string
    table_number: number
    table_type: "round" | "rectangular"
    max_seats: number
    table_assignments?: TableAssignment[]
  }
  isAdmin: boolean
  onRemoveAssignment: (assignmentId: string) => void
  onDragStart?: (e: React.DragEvent, guest: any) => void
  onDragEnd?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent, tableId: string, seatPosition?: number) => void
  onDragLeave?: () => void
  onDrop?: (e: React.DragEvent, tableId: string, seatPosition?: number) => void
  dragOverSeat?: number
  isDragOver?: boolean
}

export function VisualTable({
  table,
  isAdmin,
  onRemoveAssignment,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  dragOverSeat,
  isDragOver,
}: VisualTableProps) {
  const [hoveredSeat, setHoveredSeat] = useState<number | null>(null)

  // Create array of seats with assignments
  const seats = Array.from({ length: table.max_seats }, (_, index) => {
    const seatNumber = index + 1
    const assignment = table.table_assignments?.find((a) => a.seat_position === seatNumber)
    return {
      position: seatNumber,
      assignment,
      guest: assignment?.guests,
    }
  })

  const availableSeats = table.max_seats - (table.table_assignments?.length || 0)
  const isFullyBooked = availableSeats === 0

  // Calculate seat positions for round table
  const getSeatPosition = (seatIndex: number, totalSeats: number) => {
    const angle = (seatIndex * 360) / totalSeats - 90 // Start from top
    const radius = table.table_type === "round" ? 80 : 60
    const centerX = 120
    const centerY = 120

    const x = centerX + radius * Math.cos((angle * Math.PI) / 180)
    const y = centerY + radius * Math.sin((angle * Math.PI) / 180)

    return { x, y, angle }
  }

  const getTablePath = () => {
    if (table.table_type === "round") {
      return `M 120 120 m -60 0 a 60 60 0 1 0 120 0 a 60 60 0 1 0 -120 0`
    } else {
      return `M 60 80 L 180 80 L 180 160 L 60 160 Z`
    }
  }

  return (
    <Card
      className={`transition-all duration-200 ${isFullyBooked ? "bg-gray-50" : ""} ${
        isDragOver ? "ring-2 ring-blue-500 bg-blue-50" : ""
      } ${isAdmin ? "border-dashed border-2 border-gray-300" : ""}`}
      onDragOver={(e) => onDragOver?.(e, table.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop?.(e, table.id)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <div className={`w-4 h-4 rounded-full ${table.table_type === "round" ? "bg-blue-500" : "bg-green-500"}`} />
            Table {table.table_number}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={table.table_type === "round" ? "default" : "secondary"}>{table.table_type}</Badge>
            <Badge variant={isFullyBooked ? "destructive" : "outline"}>
              {table.table_assignments?.length || 0}/{table.max_seats}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* SVG Table Visualization */}
          <svg width="240" height="240" viewBox="0 0 240 240" className="mx-auto">
            {/* Table surface */}
            <path
              d={getTablePath()}
              fill={table.table_type === "round" ? "#e0f2fe" : "#f0fdf4"}
              stroke={table.table_type === "round" ? "#0284c7" : "#16a34a"}
              strokeWidth="2"
            />

            {/* Table number in center */}
            <text x="120" y="125" textAnchor="middle" className="text-sm font-semibold fill-gray-700">
              {table.table_number}
            </text>

            {/* Seats */}
            {seats.map((seat, index) => {
              const { x, y } = getSeatPosition(index, table.max_seats)
              const isOccupied = !!seat.guest
              const isHovered = hoveredSeat === seat.position
              const isDragOverThisSeat = dragOverSeat === seat.position

              return (
                <g key={seat.position}>
                  {/* Seat circle */}
                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill={isDragOverThisSeat ? "#3b82f6" : isOccupied ? "#10b981" : isHovered ? "#f3f4f6" : "#ffffff"}
                    stroke={isDragOverThisSeat ? "#1d4ed8" : isOccupied ? "#059669" : "#d1d5db"}
                    strokeWidth="2"
                    className={`transition-all duration-200 ${
                      isAdmin && !isOccupied ? "cursor-pointer hover:stroke-blue-500" : ""
                    }`}
                    onMouseEnter={() => setHoveredSeat(seat.position)}
                    onMouseLeave={() => setHoveredSeat(null)}
                    onDragOver={(e) => {
                      e.preventDefault()
                      onDragOver?.(e, table.id, seat.position)
                    }}
                    onDrop={(e) => onDrop?.(e, table.id, seat.position)}
                  />

                  {/* Seat number */}
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    className={`text-xs font-medium ${isOccupied ? "fill-white" : "fill-gray-600"}`}
                  >
                    {seat.position}
                  </text>

                  {/* Guest indicator */}
                  {isOccupied && (
                    <circle cx={x + 12} cy={y - 12} r="6" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
                  )}
                </g>
              )
            })}
          </svg>

          {/* Guest List */}
          <div className="mt-4 space-y-2">
            {table.table_assignments && table.table_assignments.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-700">Seated Guests:</h4>
                {table.table_assignments
                  .sort((a, b) => a.seat_position - b.seat_position)
                  .map((assignment) => (
                    <div
                      key={assignment.id}
                      className={`flex items-center justify-between text-sm p-2 rounded border transition-colors ${
                        isAdmin ? "cursor-move hover:bg-gray-50" : ""
                      }`}
                      draggable={isAdmin}
                      onDragStart={(e) =>
                        isAdmin &&
                        onDragStart?.(e, {
                          id: assignment.guests?.id,
                          name: assignment.guests?.name,
                          plus_one: assignment.guests?.plus_one,
                          dietary_restrictions: assignment.guests?.dietary_restrictions,
                          fromTableId: table.id,
                          assignmentId: assignment.id,
                          seatPosition: assignment.seat_position,
                        })
                      }
                      onDragEnd={onDragEnd}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          {isAdmin && <GripVertical className="w-3 h-3 text-gray-400" />}
                          <Badge variant="outline" className="text-xs">
                            Seat {assignment.seat_position}
                          </Badge>
                          <span className="font-medium">{assignment.guests?.name}</span>
                          {assignment.guests?.plus_one && (
                            <Badge variant="secondary" className="text-xs">
                              +1
                            </Badge>
                          )}
                        </div>
                        {assignment.guests?.dietary_restrictions && (
                          <p className="text-xs text-gray-600 mt-1 ml-5">
                            Dietary: {assignment.guests.dietary_restrictions}
                          </p>
                        )}
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onRemoveAssignment(assignment.id)}
                          className="text-red-600 hover:text-red-700 ml-2"
                        >
                          ×
                        </Button>
                      )}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <User className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">
                  {isAdmin ? "Drop guests on specific seats" : "No guests assigned"}
                </p>
              </div>
            )}

            {availableSeats > 0 && (
              <div className="text-xs text-gray-600 pt-2 border-t">
                {availableSeats} seat{availableSeats !== 1 ? "s" : ""} available
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
