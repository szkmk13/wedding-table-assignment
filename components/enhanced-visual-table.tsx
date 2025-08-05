"use client";

import React from "react";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  GripVertical,
  User,
  Edit,
  Crown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface Guest {
  id: string;
  name: string;
  plus_one: boolean;
  dietary_restrictions?: string;
}

interface TableAssignment {
  id: string;
  guest_id: string;
  seat_position: number;
  guests: Guest;
}

interface EnhancedVisualTableProps {
  table: {
    id: string;
    table_number: number;
    table_type: "round" | "rectangular";
    max_seats: number;
    custom_name?: string;
    is_presidential?: boolean;
    table_assignments?: TableAssignment[];
  };
  isAdmin: boolean;
  onRemoveAssignment: (assignmentId: string) => void;
  onUpdateTableName: (tableId: string, customName: string) => void;
  onDragStart?: (e: React.DragEvent, guest: any) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver?: (
    e: React.DragEvent,
    tableId: string,
    seatPosition?: number
  ) => void;
  onDragLeave?: () => void;
  onDrop?: (e: React.DragEvent, tableId: string, seatPosition?: number) => void;
  dragOverSeat?: number;
  isDragOver?: boolean;
}

export function EnhancedVisualTable({
  table,
  isAdmin,
  onRemoveAssignment,
  onUpdateTableName,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  dragOverSeat,
  isDragOver,
}: EnhancedVisualTableProps) {
  const [hoveredSeat, setHoveredSeat] = useState<number | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(table.custom_name || "");
  const [isExpanded, setIsExpanded] = useState(false);

  // Create array of seats with assignments
  const seats = Array.from({ length: table.max_seats }, (_, index) => {
    const seatNumber = index + 1;
    const assignment = table.table_assignments?.find(
      (a) => a.seat_position === seatNumber
    );
    return {
      position: seatNumber,
      assignment,
      guest: assignment?.guests,
    };
  });

  const availableSeats =
    table.max_seats - (table.table_assignments?.length || 0);
  const isFullyBooked = availableSeats === 0;
  const hasGuests = (table.table_assignments?.length || 0) > 0;

  // Auto-expand when guests are assigned or when dragging over
  React.useEffect(() => {
    if ((hasGuests || isDragOver) && availableSeats != 0) {
      setIsExpanded(true);
    }
  }, [hasGuests, isDragOver]);

  const getTableDisplayName = () => {
    if (table.custom_name) return table.custom_name;
    if (table.is_presidential) return "Presidential Table";
    return `Table ${table.table_number}`;
  };

  // Calculate seat positions for different table types - smaller tables
  const getSeatPosition = (seatIndex: number, totalSeats: number) => {
    if (table.table_type === "round") {
      const angle = (seatIndex * 360) / totalSeats - 90; // Start from top
      const radius = 75; // Reduced from 80
      const centerX = 100; // Reduced from 120
      const centerY = 100; // Reduced from 120

      const x = centerX + radius * Math.cos((angle * Math.PI) / 180);
      const y = centerY + radius * Math.sin((angle * Math.PI) / 180);

      return { x, y, angle };
    } else {
      // Rectangular table - presidential table has 6 seats on one long side
      const centerX = 100; // Reduced from 120
      const centerY = 100; // Reduced from 120

      if (table.is_presidential && totalSeats === 6) {
        // Presidential table: all 6 seats on one long side with better spacing
        const tableWidth = 320; // Reduced from 180
        const seatSpacing = tableWidth / (totalSeats + 1); // Add padding on sides
        const x = -60 + (seatIndex + 1) * seatSpacing; // Start from left with padding
        const y = 60; // Top side of rectangular table
        return { x, y, angle: 0 };
      } else {
        // Regular rectangular table: distribute around perimeter
        const longSide = Math.ceil(totalSeats / 2);
        const shortSide = Math.floor(totalSeats / 2);

        if (seatIndex < longSide) {
          // Top side
          const x = 50 + (seatIndex * 100) / longSide; // Reduced from 60 and 120
          const y = 70; // Reduced from 80
          return { x, y, angle: 0 };
        } else {
          // Bottom side
          const bottomIndex = seatIndex - longSide;
          const x = 150 - (bottomIndex * 100) / shortSide; // Reduced from 180 and 120
          const y = 130; // Reduced from 160
          return { x, y, angle: 180 };
        }
      }
    }
  };

  const getTablePath = () => {
    if (table.table_type === "round") {
      return `M 100 100 m -35 0 a 35 35 0 1 0 70 0 a 35 35 0 1 0 -70 0`;
    } else {
      if (table.is_presidential) {
        // Presidential table - smaller but proportional
        return `M -50 70 L 250 70 L 250 130 L -50 130 Z`; // Reduced dimensions
      } else {
        // Regular rectangular table - smaller
        return `M 50 70 L 150 70 L 150 130 L 50 130 Z`; // Reduced dimensions
      }
    }
  };

  const handleNameUpdate = () => {
    if (newName.trim() !== table.custom_name) {
      onUpdateTableName(table.id, newName.trim());
    }
    setEditingName(false);
  };

  return (
    <Card
      className={`transition-all duration-200 ${
        isFullyBooked ? "bg-gray-50" : ""
      } ${isDragOver ? "ring-2 ring-blue-500 bg-blue-50" : ""} ${
        isAdmin ? "border-dashed border-2 border-gray-300" : ""
      } ${
        table.is_presidential
          ? "ring-2 ring-yellow-400 bg-yellow-50 col-span-1  md:col-span-2 lg:col-span-3"
          : ""
      }`}
      onDragOver={(e) => onDragOver?.(e, table.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop?.(e, table.id)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            {table.is_presidential && (
              <Crown className="w-4 h-4 text-yellow-600" />
            )}
            <div
              className={`w-4 h-4 rounded-full ${
                table.table_type === "round"
                  ? "bg-blue-500"
                  : table.is_presidential
                  ? "bg-yellow-500"
                  : "bg-green-500"
              }`}
            />
            <span>{getTableDisplayName()}</span>
            {isAdmin && !table.is_presidential && (
              <Dialog open={editingName} onOpenChange={setEditingName}>
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setNewName(table.custom_name || "")}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Table Name</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder={`Table ${table.table_number}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleNameUpdate();
                        if (e.key === "Escape") setEditingName(false);
                      }}
                    />
                    <div className="flex gap-2">
                      <Button onClick={handleNameUpdate}>Save</Button>
                      <Button
                        variant="outline"
                        onClick={() => setEditingName(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-auto"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={isFullyBooked ? "destructive" : "outline"}>
              {table.table_assignments?.length || 0}/{table.max_seats}
            </Badge>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent>
          <div className="relative">
            {/* SVG Table Visualization - smaller */}
            <svg
              width={table.is_presidential ? "400" : "200"}
              height="200"
              viewBox="0 0 200 200"
              className="mx-auto"
            >
              {/* Table surface */}
              <path
                d={getTablePath()}
                fill={
                  table.is_presidential
                    ? "#fef3c7"
                    : table.table_type === "round"
                    ? "#e0f2fe"
                    : "#f0fdf4"
                }
                stroke={
                  table.is_presidential
                    ? "#d97706"
                    : table.table_type === "round"
                    ? "#0284c7"
                    : "#16a34a"
                }
                strokeWidth="1"
              />

              {/* Table name/number in center */}
              <text
                x="100"
                y="100"
                textAnchor="middle"
                className="text-xs font-semibold fill-gray-700"
              >
                {table.is_presidential
                  ? "Stół prezydialny"
                  : table.table_number}
              </text>

              {/* Seats */}
              {seats.map((seat, index) => {
                const { x, y } = getSeatPosition(index, table.max_seats);
                const isOccupied = !!seat.guest;
                const isHovered = hoveredSeat === seat.position;
                const isDragOverThisSeat = dragOverSeat === seat.position;
                // console.log(
                //   isDragOverThisSeat,
                //   isOccupied,
                //   isHovered,
                //   seat,
                //   index
                // );
                return (
                  <g key={seat.position} className="bg-red-500">
                    {/* Seat circle */}
                    <circle
                      cx={x}
                      cy={y}
                      r={22} // Slightly smaller
                      fill={
                        isDragOverThisSeat
                          ? "#3b82f6"
                          : isOccupied
                          ? "#10b981"
                          : isHovered
                          ? "#f3f4f6"
                          : "#ffffff"
                      }
                      stroke={
                        isDragOverThisSeat
                          ? "#1d4ed8"
                          : isOccupied
                          ? "#059669"
                          : "#d1d5db"
                      }
                      strokeWidth="1"
                      className={`transition-all duration-200 ${
                        isAdmin && !isOccupied
                          ? "cursor-pointer hover:stroke-blue-500"
                          : ""
                      }`}
                      onMouseEnter={() => setHoveredSeat(seat.position)}
                      onMouseLeave={() => setHoveredSeat(null)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        onDragOver?.(e, table.id, seat.position);
                      }}
                      onDrop={(e) => onDrop?.(e, table.id, seat.position)}
                    />

                    {/* Seat content - show name if occupied, number if empty */}
                    {isOccupied ? (
                      <text
                        x={x}
                        y={y + 2}
                        textAnchor="middle"
                        className="text-xs font-medium fill-white"
                        style={{
                          fontSize: table.is_presidential ? "9px" : "8px",
                        }}
                      >
                        {seat.guest?.name?.split(" ")[0] || seat.position}{" "}
                        {/* Show first name only */}
                      </text>
                    ) : (
                      <text
                        x={x}
                        y={y + 3}
                        textAnchor="middle"
                        className="text-xs font-medium fill-gray-600"
                      >
                        {/* {seat.position} */}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Guest List */}
            <div className="mt-4 space-y-2">
              {table.table_assignments && table.table_assignments.length > 0 ? (
                <div className=" space-y-2">
                  <h4 className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    Seated Guests:
                    {table.is_presidential && (
                      <Crown className="w-4 h-4 text-yellow-600" />
                    )}
                  </h4>
                  <div className="flex flex-wrap">
                    {table.table_assignments
                      .sort((a, b) => a.seat_position - b.seat_position)
                      .map((assignment) => (
                        <div
                          key={assignment.id}
                          className={`flex items-center justify-between text-sm p-2 rounded border transition-colors ${
                            isAdmin ? "cursor-move hover:bg-gray-50" : ""
                          } ${
                            table.is_presidential
                              ? "bg-yellow-50 border-yellow-200"
                              : ""
                          }`}
                          draggable={isAdmin}
                          onDragStart={(e) =>
                            isAdmin &&
                            onDragStart?.(e, {
                              id: assignment.guests?.id,
                              name: assignment.guests?.name,
                              plus_one: assignment.guests?.plus_one,
                              dietary_restrictions:
                                assignment.guests?.dietary_restrictions,
                              fromTableId: table.id,
                              assignmentId: assignment.id,
                              seatPosition: assignment.seat_position,
                            })
                          }
                          onDragEnd={onDragEnd}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              {isAdmin && (
                                <GripVertical className="w-3 h-3 text-gray-400" />
                              )}
                              <Badge variant="outline" className="text-xs">
                                Seat {assignment.seat_position}
                              </Badge>
                              <span className="font-medium">
                                {assignment.guests?.name}
                              </span>
                            </div>
                            {assignment.guests?.dietary_restrictions && (
                              <p className="text-xs text-gray-600 mt-1 ml-5">
                                Dietary:{" "}
                                {assignment.guests.dietary_restrictions}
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
                </div>
              ) : (
                <div className="text-center py-4">
                  <User className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-gray-500">
                    {isAdmin
                      ? table.is_presidential
                        ? "Drop VIP guests on specific seats"
                        : "Drop guests on specific seats"
                      : "No guests assigned"}
                  </p>
                </div>
              )}

              {availableSeats > 0 && (
                <div className="text-xs text-gray-600 pt-2 border-t">
                  {availableSeats} seat{availableSeats !== 1 ? "s" : ""}{" "}
                  available
                  {table.is_presidential && " (VIP seating)"}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
