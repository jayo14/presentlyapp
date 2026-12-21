import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Plus, Search, Map as MapIcon, RefreshCw, Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminPage, ConfirmDialog, Confirmation, LoadError, TableState } from './AdminPage';
import { apiErrorMessage } from './EntityForm';
import { RowActions } from './RowActions';
import { Venue, Institution } from '../../types';
import { venueApi } from '../../services/api/venues';
import { spatialApi } from '../../services/api/spatial';
import { institutionsApi } from '../../services/api/institutions';
import { SEO } from '../SEO';

// Lazy load heavy components
const VenueModal = lazy(() => import('./VenueModal'));
const VenueMap = lazy(() => import('./VenueMap'));

export const VenueManagement: React.FC = () => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'grid'>('map');
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  const [newVenueLocation, setNewVenueLocation] = useState<{lat: number; lng: number} | null>(null);
  const [newVenueBoundary, setNewVenueBoundary] = useState<number[][] | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isMapFullScreen, setIsMapFullScreen] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const boundaryDrawnAt = useRef(0);
  const [activeVenueIds, setActiveVenueIds] = useState<Set<number>>(new Set());

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load initial data
  useEffect(() => {
    loadData();
    fetchActiveSessions();
    
    // Refresh active sessions every minute
    const interval = setInterval(fetchActiveSessions, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveSessions = async () => {
    try {
      const ids = await venueApi.getActiveSessions();
      setActiveVenueIds(new Set(ids));
    } catch (err) {
      console.error('Failed to fetch active sessions:', err);
    }
  };

  // Filter-driven loading
  useEffect(() => {
    loadVenues(selectedInstitution || undefined);
  }, [selectedInstitution]);

  const loadData = async () => {
    try {
      setLoading(true);
      const institutionsData = await institutionsApi.getAllInstitutions();
      const currentInstitutions = Array.isArray(institutionsData) ? institutionsData : [];
      setInstitutions(currentInstitutions);
      
      // If no institutions, still finish loading
      if (currentInstitutions.length === 0) {
          setLoading(false);
      }
      // loadVenues will be triggered by selectedInstitution effect if institutions exists
      setError(null);
    } catch (err) {
      setError('Failed to load institutions');
      console.error(err);
      setLoading(false);
    }
  };

  const loadVenues = async (institutionId?: number) => {
    try {
      setLoading(true);
      const filters: any = {};
      if (institutionId) filters.institution = institutionId;
      
      const data = await venueApi.getAll(filters);
      setVenues(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError('Failed to load venues');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredVenues = (term: string) => {
    if (!Array.isArray(venues)) return [];
    const search = term.toLowerCase();
    return venues.filter(venue => {
      if (!venue) return false;
      const nameMatch = venue.name?.toLowerCase().includes(search) ?? false;
      const codeMatch = venue.code?.toLowerCase().includes(search) ?? false;
      const buildingMatch = venue.building_name?.toLowerCase().includes(search) ?? false;
      return nameMatch || codeMatch || buildingMatch;
    });
  };

  const filteredVenues = getFilteredVenues(debouncedSearchTerm);
  const displayVenues = getFilteredVenues(searchTerm);

  const handleCreateVenue = () => {
    setEditingVenue(null);
    setNewVenueLocation(null);
    setNewVenueBoundary(null);
    setIsDrawing(false);
    setShowModal(true);
  };

  const handleMapClick = (lat: number, lng: number) => {
    // When clicking on map in non-drawing mode, create venue at that location (point mode)
    if (!isDrawing && Date.now() - boundaryDrawnAt.current > 1000) {
      setNewVenueLocation({ lat, lng });
      setNewVenueBoundary(null);
      setEditingVenue(null);
      setShowModal(true);
    }
  };

  const handleBoundaryComplete = (coords: number[][]) => {
    if (coords.length > 0) {
        boundaryDrawnAt.current = Date.now();
        if (isDrawing) {
            if (selectedVenue) {
              // Update selected venue boundary directly from drawing mode
              setIsDrawing(false);
              saveBoundary(selectedVenue, coords);
            } else {
              // New venue via drawing
              setNewVenueLocation({ lat: coords[0][0], lng: coords[0][1] });
              setNewVenueBoundary(coords);
              setEditingVenue(null);
              setIsDrawing(false);
              setShowModal(true);
            }
        } else if (selectedVenue) {
            // Updating existing venue boundary directly on map
            saveBoundary(selectedVenue, coords);
        }
    }
  };

  const saveBoundary = async (venue: Venue, coords: number[][]) => {
    try {
      await handleSaveVenue({ ...venue, boundary_coordinates: coords });
      toast.success('Boundary saved');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleVenueClick = (venue: Venue) => {
    if (isDrawing) return;
    setSelectedVenue(venue);
    setIsDrawing(false);
    setNewVenueBoundary(null);
  };

  const handleEditVenue = (venue: Venue) => {
    setEditingVenue(venue);
    setIsDrawing(false);
    setNewVenueBoundary(null);
    setShowModal(true);
  };

  const handleSaveVenue = async (formData: Partial<Venue>) => {
    try {
      let savedVenue: Venue;
      // Determine if we are updating or creating
      // Use formData.id if present (e.g. from map update), otherwise check editingVenue
      const idToUpdate = formData.id || editingVenue?.id;

      // Ensure all required fields are present and properly formatted
      const cleanedData: Partial<Venue> = {
        ...formData,
        name: formData.name?.trim() || '',
        code: formData.code?.trim() || '',
        latitude: formData.latitude !== undefined ? Number(formData.latitude) : 0,
        longitude: formData.longitude !== undefined ? Number(formData.longitude) : 0,
      };

      if (idToUpdate) {
        savedVenue = await venueApi.update(idToUpdate, cleanedData);
      } else {
        savedVenue = await venueApi.create(cleanedData);
      }
      await loadVenues(selectedInstitution || undefined);
      setSelectedVenue(savedVenue);
      setViewMode('map');
      setShowModal(false);
    } catch (err) {
      console.error('Save venue error:', err);
      throw new Error(apiErrorMessage(err, 'Failed to save venue'));
    }
  };

  const handleDeleteVenue = (venue: Venue) =>
    setConfirmation({
      title: `Delete ${venue.name}?`,
      description: 'This cannot be undone.',
      action: 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          await venueApi.delete(venue.id);
          if (selectedVenue?.id === venue.id) setSelectedVenue(null);
          await loadVenues(selectedInstitution || undefined);
          toast.success('Venue deleted');
        } catch (err) {
          toast.error(apiErrorMessage(err, 'Failed to delete venue'));
        }
      },
    });

  const handleExportGeoJSON = async () => {
    try {
      const collection = await spatialApi.exportGeoJSON({ institution: selectedInstitution || undefined });
      const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spatial-features-${Date.now()}.geojson`;
      a.click();
      toast.success('GeoJSON exported');
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export GeoJSON:', err);
      setError('Failed to export GeoJSON data');
    }
  };

  const handleImportGeoJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await spatialApi.importGeoJSON(json);
      toast.success(res.message || 'GeoJSON features imported');
      await loadVenues(selectedInstitution || undefined);
    } catch (err: any) {
      console.error('Failed to import GeoJSON:', err);
      setError(err.response?.data?.error || 'Failed to import GeoJSON file');
    }
    e.target.value = '';
  };

  const renderMap = (fullScreen: boolean) => (
    <Suspense fallback={<Skeleton className="h-full min-h-[500px] w-full" />}>
      <VenueMap
        venues={filteredVenues}
        activeSessions={activeVenueIds}
        onVenueClick={handleVenueClick}
        onMapClick={handleMapClick}
        selectedVenue={selectedVenue}
        drawingMode={isDrawing}
        onBoundaryComplete={handleBoundaryComplete}
        isFullScreen={fullScreen}
        onToggleFullScreen={() => setIsMapFullScreen(!fullScreen)}
      />
    </Suspense>
  );

  return (
    <AdminPage
      title="Venues & maps"
      description="Venue locations and GeoJSON boundaries"
      actions={
        <>
          <Button variant="outline" onClick={handleExportGeoJSON}>
            <Download className="size-4" />
            Export GeoJSON
          </Button>
          <Button variant="outline" onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" />
            Import GeoJSON
          </Button>
          <Input ref={fileInput} type="file" accept=".geojson,.json" className="hidden" aria-label="GeoJSON file" onChange={handleImportGeoJSON} />
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh"
            disabled={loading}
            onClick={() => {
              loadData();
              loadVenues(selectedInstitution || undefined);
            }}
          >
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} />
          </Button>
          <Button onClick={handleCreateVenue}>
            <Plus className="size-4" />
            Add venue
          </Button>
        </>
      }
    >
      <SEO title="Venues | Admin | Presently" description="Manage campus venues with geolocation and polygon boundary mapping." />
      {error && <LoadError message={error} onRetry={() => loadVenues(selectedInstitution || undefined)} />}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, code or building..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedVenue(null);
            }}
          />
        </div>
        <Select
          value={selectedInstitution ? String(selectedInstitution) : 'all'}
          onValueChange={(value) => {
            setSelectedInstitution(value === 'all' ? null : Number(value));
            setSelectedVenue(null);
            setSearchTerm('');
          }}
        >
          <SelectTrigger className="sm:w-56" aria-label="Institution filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All institutions</SelectItem>
            {institutions.map((inst) => (
              <SelectItem key={inst.id} value={String(inst.id)}>
                {inst.short_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'map' | 'grid')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="map">Map</TabsTrigger>
            <TabsTrigger value="grid">List ({displayVenues.length})</TabsTrigger>
          </TabsList>
          {viewMode === 'map' && (
            <Button variant={isDrawing ? 'default' : 'outline'} size="sm" onClick={() => setIsDrawing(!isDrawing)}>
              <MapIcon className="size-4" />
              {isDrawing ? 'Cancel drawing' : 'Draw boundary'}
            </Button>
          )}
        </div>
        <TabsContent value="map">
          <Card className="flex h-[600px] flex-col overflow-hidden">{!isMapFullScreen && renderMap(false)}</Card>
        </TabsContent>
        <TabsContent value="grid">
          <Card>
            <CardContent className="p-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Venue</TableHead>
                      <TableHead>Building</TableHead>
                      <TableHead>Coordinates</TableHead>
                      <TableHead>Capacity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-24" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableState columns={6} loading={loading && venues.length === 0} empty={displayVenues.length === 0} message="No venues found" />
                    {displayVenues.map((venue) => (
                      <TableRow key={venue.id}>
                        <TableCell className="min-w-40">
                          <p className="font-medium">{venue.name}</p>
                          <p className="text-xs text-muted-foreground">{venue.code}</p>
                        </TableCell>
                        <TableCell>{venue.building_name || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {venue.latitude && venue.longitude
                            ? `${Number(venue.latitude).toFixed(5)}, ${Number(venue.longitude).toFixed(5)}`
                            : '—'}
                          {!!venue.boundary_coordinates?.length && (
                            <p className="text-xs text-muted-foreground">Boundary: {venue.boundary_coordinates.length} points</p>
                          )}
                        </TableCell>
                        <TableCell>{venue.capacity ?? '—'}</TableCell>
                        <TableCell>
                          <Badge variant={venue.is_active ? 'default' : 'secondary'}>{venue.is_active ? 'Active' : 'Inactive'}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`View ${venue.name} on map`}
                              onClick={() => {
                                setSelectedVenue(venue);
                                setViewMode('map');
                              }}
                            >
                              <MapIcon className="size-4" />
                            </Button>
                            <RowActions label={venue.name} onEdit={() => handleEditVenue(venue)} onDelete={() => handleDeleteVenue(venue)} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isMapFullScreen} onOpenChange={setIsMapFullScreen}>
        <DialogContent
          className="flex h-screen w-screen max-w-none flex-col gap-0 p-0 [&>button]:hidden"
          onEscapeKeyDown={(event) => isDrawing && event.preventDefault()}
        >
          <DialogTitle className="sr-only">Venue map</DialogTitle>
          <DialogDescription className="sr-only">Full screen venue map</DialogDescription>
          {isMapFullScreen && renderMap(true)}
        </DialogContent>
      </Dialog>

      {showModal && (
        <Suspense fallback={null}>
          <VenueModal
            venue={editingVenue || undefined}
            institutions={institutions}
            onSave={handleSaveVenue}
            onClose={() => {
              setShowModal(false);
              setNewVenueLocation(null);
              setNewVenueBoundary(null);
            }}
            initialLocation={newVenueLocation}
            initialBoundary={newVenueBoundary}
            drawMode={newVenueBoundary ? 'polygon' : 'point'}
          />
        </Suspense>
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </AdminPage>
  );
};

export default VenueManagement;
