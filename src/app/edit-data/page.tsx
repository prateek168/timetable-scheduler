"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Save, BookOpen, DoorOpen } from "lucide-react";

export default function EditDataPage() {
  const [data, setData] = useState<any>(null);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [editingRoom, setEditingRoom] = useState<any>(null);
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [roomOriginalId, setRoomOriginalId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/data")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((err) => console.error(err));
  }, []);

  const openNewCourse = () => {
    setEditingCourse({
      id: "",
      subject: "",
      teacher: "",
      students: 40,
      class_section: "VIAIML-1",
    });
    setCourseDialogOpen(true);
  };

  const openEditCourse = (course: any) => {
    setEditingCourse({
      ...course,
      class_section: course.class_section ?? "",
    });
    setCourseDialogOpen(true);
  };

  const handleSaveCourse = () => {
    if (!editingCourse) return;
    setData((prev: any) => {
      const courses = [...prev.courses];
      const idx = courses.findIndex((c: any) => c.id === editingCourse.id);
      if (idx >= 0) {
        courses[idx] = editingCourse;
      } else {
        courses.push({ ...editingCourse, id: `C${courses.length + 1}` });
      }
      return { ...prev, courses };
    });
    setCourseDialogOpen(false);
    setEditingCourse(null);
  };

  const handleDeleteCourse = (id: string) => {
    setData((prev: any) => ({
      ...prev,
      courses: prev.courses.filter((c: any) => c.id !== id),
    }));
  };

  const openNewRoom = () => {
    setEditingRoom({ id: "", capacity: 60 });
    setRoomOriginalId(null);
    setRoomDialogOpen(true);
  };

  const openEditRoom = (room: any) => {
    setEditingRoom({ ...room });
    setRoomOriginalId(room.id);
    setRoomDialogOpen(true);
  };

  const handleSaveRoom = () => {
    if (!editingRoom) return;
    setData((prev: any) => {
      const rooms = [...prev.rooms];
      if (roomOriginalId !== null && roomOriginalId !== "") {
        const idx = rooms.findIndex((r: any) => r.id === roomOriginalId);
        if (idx >= 0) {
          rooms[idx] = { id: editingRoom.id, capacity: editingRoom.capacity };
        }
      } else {
        rooms.push({ id: editingRoom.id, capacity: editingRoom.capacity });
      }
      return { ...prev, rooms };
    });
    setRoomDialogOpen(false);
    setEditingRoom(null);
    setRoomOriginalId(null);
  };

  const handleDeleteRoom = (id: string) => {
    setData((prev: any) => ({
      ...prev,
      rooms: prev.rooms.filter((r: any) => r.id !== id),
    }));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/save-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!data) {
    return (
      <div className="container py-12 text-center text-muted-foreground">
        Loading data...
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit institutional data</h1>
          <p className="text-muted-foreground mt-1">
            Courses, class & section codes, and rooms. Save to persist to disk.
          </p>
        </div>
        <Button onClick={handleSaveAll} disabled={isSaving} className="min-w-[140px]" type="button">
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? "Saving..." : saved ? "Saved ✓" : "Save all"}
        </Button>
      </div>

      <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCourse?.id ? "Edit course" : "Add course"}</DialogTitle>
            <DialogDescription>Update fields and save.</DialogDescription>
          </DialogHeader>
          {editingCourse && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Subject</Label>
                <Input
                  value={editingCourse.subject}
                  onChange={(e) => setEditingCourse({ ...editingCourse, subject: e.target.value })}
                  placeholder="e.g. Data Structures"
                />
              </div>
              <div className="space-y-2">
                <Label>Teacher (first name)</Label>
                <Input
                  value={editingCourse.teacher}
                  onChange={(e) => setEditingCourse({ ...editingCourse, teacher: e.target.value })}
                  placeholder="e.g. Arjun"
                />
              </div>
              <div className="space-y-2">
                <Label>Class & section</Label>
                <Input
                  value={editingCourse.class_section ?? ""}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, class_section: e.target.value })
                  }
                  placeholder="e.g. VAIML-2, VIICSE-1"
                />
              </div>
              <div className="space-y-2">
                <Label>Students enrolled</Label>
                <Input
                  type="number"
                  value={editingCourse.students}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, students: parseInt(e.target.value, 10) || 0 })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setCourseDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveCourse}>
              Save course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{roomOriginalId ? "Edit room" : "Add room"}</DialogTitle>
            <DialogDescription>Room id and capacity.</DialogDescription>
          </DialogHeader>
          {editingRoom && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Room ID</Label>
                <Input
                  value={editingRoom.id}
                  onChange={(e) => setEditingRoom({ ...editingRoom, id: e.target.value })}
                  placeholder="e.g. R101"
                />
              </div>
              <div className="space-y-2">
                <Label>Capacity</Label>
                <Input
                  type="number"
                  value={editingRoom.capacity}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, capacity: parseInt(e.target.value, 10) || 0 })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setRoomDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveRoom}>
              Save room
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Courses ({data.courses.length})
            </CardTitle>
            <CardDescription>Edit offerings and section codes.</CardDescription>
          </div>
          <Button variant="outline" size="sm" type="button" onClick={openNewCourse}>
            <Plus className="mr-2 h-4 w-4" />
            Add course
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border max-h-[400px] overflow-y-auto ring-1 ring-border">
            <Table>
              <TableHeader className="bg-muted/50 sticky top-0">
                <TableRow>
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead className="text-right">Students</TableHead>
                  <TableHead className="text-right w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.courses.map((course: any) => (
                  <TableRow key={course.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {course.id}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{course.subject}</TableCell>
                    <TableCell className="font-mono text-sm">{course.class_section ?? "—"}</TableCell>
                    <TableCell>{course.teacher}</TableCell>
                    <TableCell className="text-right">{course.students}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          type="button"
                          onClick={() => openEditCourse(course)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          type="button"
                          onClick={() => handleDeleteCourse(course.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DoorOpen className="h-5 w-5" />
              Rooms ({data.rooms.length})
            </CardTitle>
            <CardDescription>Classrooms and labs used by the scheduler.</CardDescription>
          </div>
          <Button variant="outline" size="sm" type="button" onClick={openNewRoom}>
            <Plus className="mr-2 h-4 w-4" />
            Add room
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border ring-1 ring-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Room ID</TableHead>
                  <TableHead className="text-right">Capacity</TableHead>
                  <TableHead className="text-right w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rooms.map((room: any) => (
                  <TableRow key={room.id}>
                    <TableCell className="font-medium">{room.id}</TableCell>
                    <TableCell className="text-right">{room.capacity}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          type="button"
                          onClick={() => openEditRoom(room)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          type="button"
                          onClick={() => handleDeleteRoom(room.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
