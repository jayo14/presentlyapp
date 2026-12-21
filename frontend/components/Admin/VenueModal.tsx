import React, { useState, useEffect } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Venue, Institution } from '../../types';
import { geolocationService } from '../../services/geolocation';

interface VenueModalProps {
  venue?: Venue;
  institutions: Institution[];
  onSave: (data: Partial<Venue>) => Promise<void>;
  onClose: () => void;
  initialLocation?: { lat: number; lng: number } | null;
  initialBoundary?: number[][] | null;
  drawMode?: 'point' | 'polygon';
}

const PRESET_COLORS = [
  '#6366f1', '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6',
];

export const VenueModal: React.FC<VenueModalProps> = React.memo(({
  venue,
  institutions,
  onSave,
  onClose,
  initialLocation,
  initialBoundary,
  drawMode,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Venue>>({
    institution:
      venue?.institution ||
      venue?.institution_id ||
      (institutions.length > 0 ? institutions[0].id : undefined),
    name: venue?.name || '',
    code: venue?.code || '',
    description: venue?.description || '',
    building_name: venue?.building_name || '',
    floor_number: venue?.floor_number || '',
    room_number: venue?.room_number || '',
    capacity: venue?.capacity || undefined,
    latitude: initialLocation?.lat ?? venue?.latitude ?? 0,
    longitude: initialLocation?.lng ?? venue?.longitude ?? 0,
    elevation: venue?.elevation || undefined,
    boundary_coordinates: initialBoundary || venue?.boundary_coordinates || [],
    verification_radius: venue?.verification_radius || 100,
    venue_color: venue?.venue_color || '#6366f1',
    venue_opacity: venue?.venue_opacity ?? 0.15,
    border_width: venue?.border_width ?? 2,
    is_active: venue?.is_active !== false,
  });

  const [boundaryInput, setBoundaryInput] = useState('');

  useEffect(() => {
    if (initialBoundary && initialBoundary.length > 0) {
      setBoundaryInput(JSON.stringify(initialBoundary, null, 2));
      setFormData((prev) => ({
        ...prev,
        boundary_coordinates: initialBoundary,
      }));
    } else if (venue?.boundary_coordinates && venue.boundary_coordinates.length > 0) {
      setBoundaryInput(JSON.stringify(venue.boundary_coordinates, null, 2));
    } else {
      setBoundaryInput('');
    }
  }, [venue, initialBoundary]);

  const handleChange = (field: keyof Venue, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBoundaryChange = (value: string) => {
    setBoundaryInput(value);
    try {
      if (value.trim()) {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          setFormData((prev) => ({ ...prev, boundary_coordinates: parsed }));
        }
      } else {
        setFormData((prev) => ({ ...prev, boundary_coordinates: [] }));
      }
    } catch {
      // Invalid JSON, ignore
    }
  };

  const getCurrentLocation = async () => {
    setLoading(true);
    setError(null);
    try {
      const position = await geolocationService.getCurrentPosition();
      handleChange('latitude', position.latitude);
      handleChange('longitude', position.longitude);
      if (position.altitude) handleChange('elevation', position.altitude);
    } catch (err: any) {
      setError('Failed to get current location: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name?.trim()) {
      setError('Venue name is required');
      return;
    }
    if (!formData.code?.trim()) {
      setError('Venue code is required');
      return;
    }
    if (!formData.institution) {
      setError(
        'Please select an institution. If none exist, please create one first in the Institutions tab.',
      );
      return;
    }
    const hasBoundaryNow = !!(formData.boundary_coordinates && formData.boundary_coordinates.length >= 3);
    if (!hasBoundaryNow && (formData.latitude == null || formData.longitude == null)) {
      setError('Latitude and longitude are required when boundary polygon is not provided');
      return;
    }
    if (!hasBoundaryNow && !formData.verification_radius) {
      setError('Verification radius is required when boundary polygon is not provided');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const payload: Partial<Venue> = { ...formData };

      if (hasBoundaryNow && (payload.latitude == null || payload.longitude == null)) {
        const [firstLat, firstLng] = payload.boundary_coordinates![0];
        payload.latitude = firstLat;
        payload.longitude = firstLng;
      }
      if (!payload.boundary_coordinates?.length) {
        delete payload.boundary_coordinates;
      }
      await onSave(payload);
    } catch (err: any) {
      setError(err.message || 'Failed to save venue');
    } finally {
      setLoading(false);
    }
  };

  const hasBoundary = !!(
    formData.boundary_coordinates && formData.boundary_coordinates.length >= 3
  );
  const isPolygonMode = hasBoundary || drawMode === 'polygon';

  const textField = (
    field: 'name' | 'code' | 'building_name' | 'floor_number' | 'room_number',
    label: string,
    placeholder: string,
  ) => (
    <div className="space-y-2">
      <Label htmlFor={`venue-${field}`}>{label}</Label>
      <Input
        id={`venue-${field}`}
        value={formData[field] ?? ''}
        placeholder={placeholder}
        onChange={(e) => handleChange(field, e.target.value)}
      />
    </div>
  );

  const numberField = (
    field: 'capacity' | 'latitude' | 'longitude' | 'elevation' | 'verification_radius',
    label: string,
    step = '1',
  ) => (
    <div className="space-y-2">
      <Label htmlFor={`venue-${field}`}>{label}</Label>
      <Input
        id={`venue-${field}`}
        type="number"
        step={step}
        value={formData[field] ?? ''}
        onChange={(e) => handleChange(field, e.target.value === '' ? undefined : Number(e.target.value))}
      />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{venue ? 'Edit venue' : 'New venue'}</DialogTitle>
          <DialogDescription>
            {isPolygonMode ? 'Polygon boundary drawn on the map.' : 'Point location with a verification radius.'}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="grid gap-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="venue-institution">Institution</Label>
              <Select
                value={formData.institution ? String(formData.institution) : ''}
                onValueChange={(value) => handleChange('institution', Number(value))}
              >
                <SelectTrigger id="venue-institution">
                  <SelectValue placeholder="Select institution" />
                </SelectTrigger>
                <SelectContent>
                  {institutions.map((inst) => (
                    <SelectItem key={inst.id} value={String(inst.id)}>
                      {inst.short_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {textField('name', 'Venue name', 'e.g. Main Lecture Hall')}
            {textField('code', 'Venue code', 'e.g. MLH-101')}
            {textField('building_name', 'Building name', 'e.g. Science Block A')}
            {textField('floor_number', 'Floor number', 'e.g. Ground Floor')}
            {textField('room_number', 'Room number', 'e.g. 101')}
            {numberField('capacity', 'Capacity')}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="venue-description">Description</Label>
              <Textarea
                id="venue-description"
                value={formData.description ?? ''}
                onChange={(e) => handleChange('description', e.target.value)}
              />
            </div>
          </section>

          {!isPolygonMode && (
            <section className="grid gap-4 md:grid-cols-3">
              <div className="flex items-center justify-between gap-2 md:col-span-3">
                <h3 className="font-semibold">Location</h3>
                <Button type="button" variant="outline" size="sm" onClick={getCurrentLocation} disabled={loading}>
                  <MapPin className="size-4" />
                  Use current location
                </Button>
              </div>
              {numberField('latitude', 'Latitude', 'any')}
              {numberField('longitude', 'Longitude', 'any')}
              {numberField('elevation', 'Elevation (m)', 'any')}
              {numberField('verification_radius', 'Verification radius (m)')}
            </section>
          )}

          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="venue-boundary">Boundary polygon (optional)</Label>
              {hasBoundary && <Badge variant="secondary">{formData.boundary_coordinates!.length} points</Badge>}
            </div>
            <Textarea
              id="venue-boundary"
              className="min-h-24 font-mono"
              value={boundaryInput}
              placeholder="[[7.5629, 4.5200], [7.5630, 4.5201], [7.5631, 4.5199]]"
              onChange={(e) => handleBoundaryChange(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">JSON array of [latitude, longitude] pairs, or draw it on the map.</p>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="venue-color">Venue colour</Label>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <Button
                    key={c}
                    type="button"
                    size="icon"
                    variant="outline"
                    className={`size-8 rounded-full ${formData.venue_color === c ? 'ring-2 ring-ring ring-offset-2' : ''}`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select colour ${c}`}
                    aria-pressed={formData.venue_color === c}
                    onClick={() => handleChange('venue_color', c)}
                  />
                ))}
                <Input
                  id="venue-color"
                  type="color"
                  className="w-16 p-1"
                  value={formData.venue_color || '#6366f1'}
                  onChange={(e) => handleChange('venue_color', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-3">
              <Label>Fill opacity: {Math.round((formData.venue_opacity ?? 0.15) * 100)}%</Label>
              <Slider
                aria-label="Fill opacity"
                min={0}
                max={1}
                step={0.05}
                value={[formData.venue_opacity ?? 0.15]}
                onValueChange={([value]) => handleChange('venue_opacity', value)}
              />
            </div>
            <div className="space-y-3">
              <Label>Border width: {formData.border_width ?? 2}px</Label>
              <Slider
                aria-label="Border width"
                min={1}
                max={8}
                step={1}
                value={[formData.border_width ?? 2]}
                onValueChange={([value]) => handleChange('border_width', value)}
              />
            </div>
          </section>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="venue-is-active">Active and available for use</Label>
            <Switch
              id="venue-is-active"
              checked={formData.is_active}
              onCheckedChange={(value) => handleChange('is_active', value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {venue ? 'Save changes' : 'Create venue'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});

VenueModal.displayName = 'VenueModal';

export default VenueModal;
