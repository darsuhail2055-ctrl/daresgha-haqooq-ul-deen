"use client"

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { currentUser, MOCK_STUDENTS } from '@/lib/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, Eye } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function StudentsPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredStudents = MOCK_STUDENTS.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.rollNumber.includes(searchTerm)
  );

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
            <p className="text-muted-foreground">Manage student profiles and academic links.</p>
          </div>
          <Button className="gap-2 font-semibold">
            <Plus size={18} />
            Add New Student
          </Button>
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search by name or roll number..." 
                className="pl-10 h-10" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStudents.map((student) => (
                <Card key={student.id} className="border border-border/50 hover:shadow-md transition-all group">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4">
                        <Avatar className="w-12 h-12 border-2 border-primary/10">
                          <AvatarImage src={`https://picsum.photos/seed/${student.id}/100/100`} />
                          <AvatarFallback>{student.name[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{student.name}</h3>
                          <p className="text-xs text-muted-foreground">Roll: {student.rollNumber}</p>
                          <p className="text-xs font-medium text-accent mt-1">{student.className} - {student.section}</p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="gap-2"><Eye size={14} /> View Profile</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2"><Edit2 size={14} /> Edit Details</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 text-destructive"><Trash2 size={14} /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    
                    <div className="mt-6 pt-6 border-t border-border flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Parent Email</p>
                        <p className="text-xs font-medium truncate max-w-[120px]">{student.email}</p>
                      </div>
                      <Button variant="secondary" size="sm" className="h-8 text-xs font-semibold">View Stats</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}