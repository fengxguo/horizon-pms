"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

const ROOM_TYPES = [
  { value: "bedroom", label: "Bedroom" },
  { value: "bathroom", label: "Bathroom" },
  { value: "living_room", label: "Living Room" },
  { value: "kitchen", label: "Kitchen" },
  { value: "dining_room", label: "Dining Room" },
  { value: "office", label: "Office" },
  { value: "other", label: "Other" },
];

const BED_TYPES = [
  { value: "king", label: "King" },
  { value: "queen", label: "Queen" },
  { value: "full", label: "Full" },
  { value: "twin", label: "Twin" },
  { value: "bunk", label: "Bunk" },
  { value: "sofa_bed", label: "Sofa Bed" },
  { value: "crib", label: "Crib" },
];

interface RoomData {
  id?: string;
  type: string;
  beds: Array<{ type: string; count: number }>;
  isMaster: boolean;
  isPrivate: boolean;
  hasTv: boolean;
  hasDvd: boolean;
  hasBalcony: boolean;
  hasSharedBathroom: boolean;
}

interface RoomEditorProps {
  propertyId: string;
  rooms: Array<{
    id: string;
    type: string;
    beds: unknown;
    isMaster: boolean;
    isPrivate: boolean;
    hasTv: boolean;
    hasDvd: boolean;
    hasBalcony: boolean;
    hasSharedBathroom: boolean;
  }>;
  onSaved: () => void;
}

function parseBeds(beds: unknown): Array<{ type: string; count: number }> {
  if (Array.isArray(beds)) return beds;
  return [];
}

export function RoomEditor({ propertyId, rooms, onSaved }: RoomEditorProps) {
  const [saving, setSaving] = useState(false);
  const [roomList, setRoomList] = useState<RoomData[]>(
    rooms.map((r) => ({
      id: r.id,
      type: r.type,
      beds: parseBeds(r.beds),
      isMaster: r.isMaster,
      isPrivate: r.isPrivate,
      hasTv: r.hasTv,
      hasDvd: r.hasDvd,
      hasBalcony: r.hasBalcony,
      hasSharedBathroom: r.hasSharedBathroom,
    }))
  );

  const addRoom = () => {
    setRoomList((prev) => [
      ...prev,
      {
        type: "bedroom",
        beds: [],
        isMaster: false,
        isPrivate: true,
        hasTv: false,
        hasDvd: false,
        hasBalcony: false,
        hasSharedBathroom: false,
      },
    ]);
  };

  const removeRoom = (index: number) => {
    setRoomList((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRoom = (index: number, field: string, value: unknown) => {
    setRoomList((prev) =>
      prev.map((room, i) =>
        i === index ? { ...room, [field]: value } : room
      )
    );
  };

  const addBed = (roomIndex: number) => {
    setRoomList((prev) =>
      prev.map((room, i) =>
        i === roomIndex
          ? { ...room, beds: [...room.beds, { type: "queen", count: 1 }] }
          : room
      )
    );
  };

  const updateBed = (
    roomIndex: number,
    bedIndex: number,
    field: string,
    value: string | number
  ) => {
    setRoomList((prev) =>
      prev.map((room, i) =>
        i === roomIndex
          ? {
              ...room,
              beds: room.beds.map((bed, bi) =>
                bi === bedIndex ? { ...bed, [field]: value } : bed
              ),
            }
          : room
      )
    );
  };

  const removeBed = (roomIndex: number, bedIndex: number) => {
    setRoomList((prev) =>
      prev.map((room, i) =>
        i === roomIndex
          ? { ...room, beds: room.beds.filter((_, bi) => bi !== bedIndex) }
          : room
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rooms: roomList.map((r) => ({
            id: r.id,
            type: r.type,
            beds: r.beds,
            isMaster: r.isMaster,
            isPrivate: r.isPrivate,
            hasTv: r.hasTv,
            hasDvd: r.hasDvd,
            hasBalcony: r.hasBalcony,
            hasSharedBathroom: r.hasSharedBathroom,
          })),
        }),
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">
          Rooms ({roomList.length})
        </h3>
        <Button variant="outline" size="sm" onClick={addRoom}>
          <Plus className="mr-1 h-4 w-4" />
          Add Room
        </Button>
      </div>

      {roomList.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          No rooms added yet. Click &quot;Add Room&quot; to get started.
        </p>
      )}

      {roomList.map((room, roomIndex) => (
        <Card key={room.id ?? `new-${roomIndex}`}>
          <CardHeader className="flex flex-row items-center justify-between py-3">
            <CardTitle className="text-sm">
              Room {roomIndex + 1}
              {room.isMaster ? " (Master)" : ""}
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              onClick={() => removeRoom(roomIndex)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={room.type}
                  onValueChange={(v) => updateRoom(roomIndex, "type", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROOM_TYPES.map((rt) => (
                      <SelectItem key={rt.value} value={rt.value}>
                        {rt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 sm:col-span-3 items-end">
                {[
                  { key: "isMaster", label: "Master" },
                  { key: "isPrivate", label: "Private" },
                  { key: "hasTv", label: "TV" },
                  { key: "hasDvd", label: "DVD" },
                  { key: "hasBalcony", label: "Balcony" },
                  { key: "hasSharedBathroom", label: "Shared Bath" },
                ].map((opt) => (
                  <div key={opt.key} className="flex items-center space-x-1">
                    <Checkbox
                      id={`room-${roomIndex}-${opt.key}`}
                      checked={!!room[opt.key as keyof RoomData]}
                      onCheckedChange={(checked) =>
                        updateRoom(roomIndex, opt.key, !!checked)
                      }
                    />
                    <Label
                      htmlFor={`room-${roomIndex}-${opt.key}`}
                      className="text-xs font-normal cursor-pointer"
                    >
                      {opt.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Beds */}
            {room.type === "bedroom" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Beds</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => addBed(roomIndex)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add Bed
                  </Button>
                </div>
                {room.beds.map((bed, bedIndex) => (
                  <div
                    key={bedIndex}
                    className="flex items-center gap-2"
                  >
                    <Select
                      value={bed.type}
                      onValueChange={(v) =>
                        updateBed(roomIndex, bedIndex, "type", v)
                      }
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BED_TYPES.map((bt) => (
                          <SelectItem key={bt.value} value={bt.value}>
                            {bt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min={1}
                      className="w-20"
                      value={bed.count}
                      onChange={(e) =>
                        updateBed(
                          roomIndex,
                          bedIndex,
                          "count",
                          parseInt(e.target.value, 10) || 1
                        )
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => removeBed(roomIndex, bedIndex)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Rooms"}
        </Button>
      </div>
    </div>
  );
}
