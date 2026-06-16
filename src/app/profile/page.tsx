
'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserCircle, Mail, Shield, Save, Loader2 } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function ProfilePage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const userDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: userData, loading } = useDoc<any>(userDocRef);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '',
  });

  useEffect(() => {
    if (userData) {
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        role: userData.role || 'ADMIN',
      });
    } else if (user) {
      setFormData(prev => ({ ...prev, email: user.email || '' }));
    }
  }, [userData, user]);

  const handleSaveProfile = () => {
    if (!db || !user) return;
    
    const docRef = doc(db, 'users', user.uid);
    const payload = {
      ...formData,
      id: user.uid,
    };

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: "Profile updated", description: "Your details have been saved." });
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  if (!user) return null;

  return (
    <DashboardLayout user={{ ...formData, id: user.uid } as User}>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Account Profile</h1>
          <p className="text-muted-foreground">Manage your personal information and preferences.</p>
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center gap-6 pb-8 border-b border-border/50">
            <Avatar className="w-20 h-20 border-4 border-primary/10">
              <AvatarImage src={`https://picsum.photos/seed/${user.uid}/200/200`} />
              <AvatarFallback><UserCircle size={40} /></AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-2xl">{formData.name || 'User Name'}</CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <Shield size={14} /> {formData.role} Profile
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-8 space-y-6">
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
            ) : (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="name">Display Name</Label>
                  <Input 
                    id="name" 
                    value={formData.name} 
                    onChange={(e) => setFormData({...formData, name: e.target.value})} 
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <Input 
                      id="email" 
                      value={formData.email} 
                      disabled 
                      className="pl-10 bg-muted/50"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground italic">Email changes must be requested through system administration.</p>
                </div>
                <div className="grid gap-2">
                  <Label>Assigned Role</Label>
                  <Input value={formData.role} disabled className="bg-muted/50 capitalize" />
                </div>
                
                <div className="pt-6 border-t border-border flex justify-end">
                  <Button className="gap-2 font-semibold" onClick={handleSaveProfile}>
                    <Save size={18} />
                    Update Profile
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
