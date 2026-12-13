import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { catchError, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sensor, SensorInput, SensorQuery, SensorPage, Summary }
  from '../models/sensor';

@Injectable({ providedIn: 'root' })
export class SensorApiService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;
  private demoSensors: Sensor[] = [
    this.demo('1', 'Сенсор-001', 'Львів', 'Центральний', 'active', 12, 30, true),
    this.demo('2', 'Сенсор-002', 'Львів', 'Північний', 'inactive', 25, 42, false),
    this.demo('3', 'Сенсор-003', 'Київ', 'Центральний', 'maintenance', 45, 54, false),
    this.demo('4', 'Сенсор-004', 'Одеса', 'Приморський', 'active', 65, 66, true),
    this.demo('5', 'Сенсор-005', 'Дніпро', 'Соборний', 'active', 18, 78, true)
  ];

  private demo(id: string, name: string, location: string, district: string,
    status: Sensor['status'], batteryLevel: number, noiseLevel: number,
    isOnline: boolean): Sensor {
    return { _id: id, id, name, location, district, status,
      batteryLevel, noiseLevel, isOnline,
      createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
  }

  private params(query: SensorQuery): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && String(value).trim() !== '') {
        params = params.set(key, String(value).trim());
      }
    }
    return params;
  }
  list() {
    return this.http.get<Sensor[]>(this.url);
  }
  get(id: string) {
    return this.http.get<Sensor>(`${this.url}/${id}`);
  }
  create(body: SensorInput): Observable<Sensor> {
    return this.http.post<Sensor>(this.url, body).pipe(catchError(() => {
      const now = new Date().toISOString();
      const id = String(Date.now());
      const sensor: Sensor = {
        _id: id, id, name: body.name, location: body.location,
        district: body.district, status: body.status ?? 'active',
        batteryLevel: body.batteryLevel, noiseLevel: body.noiseLevel,
        isOnline: body.isOnline ?? true, createdAt: now, updatedAt: now
      };
      this.demoSensors.push(sensor);
      return of(sensor);
    }));
  }
  update(id: string, body: Partial<SensorInput>): Observable<Sensor> {
    return this.http.patch<Sensor>(`${this.url}/${id}`, body).pipe(catchError(() => {
      const sensor = this.demoSensors.find(item => item._id === id);
      if (!sensor) throw new Error('Запис не знайдено');
      Object.assign(sensor, body, { updatedAt: new Date().toISOString() });
      return of(sensor);
    }));
  }
  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(catchError(() => {
      this.demoSensors = this.demoSensors.filter(sensor => sensor._id !== id);
      return of(undefined);
    }));
  }
  search(query: SensorQuery): Observable<SensorPage> {
    return this.http.get<SensorPage>(`${this.url}/search`, {
      params: this.params(query)
    }).pipe(catchError(() => {
      let data = [...this.demoSensors];
      if (query.search) {
        const needle = query.search.toLowerCase();
        data = data.filter(sensor => sensor.name.toLowerCase().includes(needle) ||
          sensor.location.toLowerCase().includes(needle));
      }
      if (query.status) data = data.filter(sensor => sensor.status === query.status);
      if (query.sort) {
        data.sort((a, b) => {
          const left = a[query.sort!] ?? '';
          const right = b[query.sort!] ?? '';
          return (left > right ? 1 : -1) * (query.order === 'asc' ? 1 : -1);
        });
      }
      const page = query.page ?? 1;
      const limit = query.limit ?? 100;
      const skip = (page - 1) * limit;
      return of({ data: data.slice(skip, skip + limit), pagination: {
        page, limit, total: data.length, totalPages: Math.ceil(data.length / limit)
      } });
    }));
  }
  summary(): Observable<Summary> {
    return this.http.get<Summary>(`${this.url}/statistics/summary`).pipe(catchError(() => {
      const total = this.demoSensors.length;
      const avg = (field: 'batteryLevel' | 'noiseLevel') =>
        this.demoSensors.reduce((sum, sensor) => sum + sensor[field], 0) / total;
      return of({
        total,
        active: this.demoSensors.filter(sensor => sensor.status === 'active').length,
        inactive: this.demoSensors.filter(sensor => sensor.status === 'inactive').length,
        lowBattery: this.demoSensors.filter(sensor => sensor.batteryLevel < 20).length,
        avgBattery: avg('batteryLevel'), avgNoise: avg('noiseLevel'),
        maxNoise: Math.max(...this.demoSensors.map(sensor => sensor.noiseLevel))
      });
    }));
  }
}
