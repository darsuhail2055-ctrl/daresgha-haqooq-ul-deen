
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, ShieldCheck, UserCog, UserMinus, UserPlus, Loader2, AlertTriangle } from 'lucide-react';
import { collection, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { User, Role } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function AdminsPage() {
  const { user: authUser, loading: authLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const profileRef = useMemoFirebase(() => {
    if (!db || !authUser) return null;
    return doc(db, 'users', authUser.uid);
  }, [db, authUser]);
  const { data: profile, loading: profileLoading } = useDoc<User>(profileRef);

  const isPrimaryAdmin = profile?.role === 'PRIMARY_ADMIN';

  const usersQuery = useMemoFirebase(() => {
    if (!db || !isPrimaryAdmin) return null;
    return collection(db, 'users');
  }, [db, isPrimaryAdmin]);
  const { data: users, loading: usersLoading } = useCollection<User>(usersQuery);

  const handleUpdateRole = (userId: string, targetRole: Role) => {
    if (!db) return;
    setUpdatingId(userId);
    const userRef = doc(db, 'users', userId);
    
    updateDoc(userRef, { role: targetRole })
      .then(() => {
        toast({ title: "Role Updated", description: `User role changed to ${targetRole.replace('_', ' ')}.` });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { role: targetRole }
        }));
      })
      .finally(() => setUpdatingId(null));
  };

  const handleDeleteUser = (userId: string, targetRole: Role) => {
    if (targetRole === 'PRIMARY_ADMIN') {
      toast({ variant: "destructive", title: "Access Denied", description: "Primary Admins cannot be deleted." });
      return;
    }
    if (!db || !confirm("Are you sure? This will permanently remove the user profile from the database.")) return;
    
    const userRef = doc(db, 'users', userId);
    deleteDoc(userRef)
      .then(() => {
        toast({ title: "User Removed", description: "The profile has been deleted." });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'delete'
        }));
      });
  };

  if (authLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;

  if (!isPrimaryAdmin) {
    return (
      <DashboardLayout user={profile as User || { role: 'STUDENT' }}>
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-10">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Primary Admin Only</AlertTitle>
          <AlertDescription>
            You do not have permission to manage system administrators or users.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  const filteredUsers = (users || []).filter(u => 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <DashboardLayout user={profile as User}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">System User Management</h1>
          <p className="text-muted-foreground">Manage roles, promote administrators, and oversee all system users.</p>
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="relative max-w-sm w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input 
                  placeholder="Search users by name or email..." 
                  className="pl-10" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border bg-muted/20 gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {u.name?.[0] || 'U'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">{u.name}</p>
                          <Badge variant={u.role === 'PRIMARY_ADMIN' ? 'default' : u.role === 'SUB_ADMIN' ? 'secondary' : 'outline'}>
                            {u.role?.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {u.role !== 'PRIMARY_ADMIN' && (
                        <>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleUpdateRole(u.id, u.role === 'SUB_ADMIN' ? 'TEACHER' : 'SUB_ADMIN')}
                            disabled={updatingId === u.id}
                          >
                            {updatingId === u.id ? <Loader2 className="animate-spin mr-1" size={12} /> : null}
                            {u.role === 'SUB_ADMIN' ? "Demote to Teacher" : "Promote to Sub Admin"}
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => handleDeleteUser(u.id, u.role)}>
                            <UserMinus size={14} />
                          </Button>
                        </>
                      )}
                      {u.role === 'PRIMARY_ADMIN' && (
                        <Badge className="bg-green-600">Primary Administrator</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
