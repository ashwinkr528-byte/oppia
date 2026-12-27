// Copyright 2020 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for pieChart.
 */

// @ts-nocheck

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  waitForAsync,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {FormsModule} from '@angular/forms';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {
  InsertScriptService,
  KNOWN_SCRIPTS,
} from 'services/insert-script.service';
import {PieChartComponent} from './pie-chart.component';

describe('Pie Chart component', () => {
  let component: PieChartComponent;
  let fixture: ComponentFixture<PieChartComponent>;
  let resizeEvent = new EventEmitter();
  let mockedChart: google.visualization.PieChart;
  let insertScriptService: jasmine.SpyObj<InsertScriptService>;

  class MockWindowDimensionsService {
    getResizeEvent() {
      return resizeEvent;
    }
  }

  beforeEach(waitForAsync(() => {
    insertScriptService = jasmine.createSpyObj('InsertScriptService', [
      'loadScript',
    ]);
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [PieChartComponent],
      providers: [
        {
          provide: WindowDimensionsService,
          useClass: MockWindowDimensionsService,
        },
        {
          provide: InsertScriptService,
          useValue: insertScriptService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PieChartComponent);
    component = fixture.componentInstance;

    mockedChart = {
      draw: () => {},
      data: 1,
    } as unknown as google.visualization.PieChart;

    // This approach was choosen because spyOnProperty() doesn't work on
    // properties that doesn't have a get access type.
    // Without this approach the test will fail because it'll throw
    // 'Property google does not have access type get' error.
    // eslint-disable-next-line max-len
    // ref: https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty
    // ref: https://github.com/jasmine/jasmine/issues/1415
    Object.defineProperty(window, 'google', {
      get: () => ({}),
      configurable: true,
    });
    component.data = [];
    component.chart = mockedChart;
    component.options = {
      title: 'Pie title',
      legendPosition: '',
      pieHole: 0,
      pieSliceTextStyleColor: '#fff',
      pieSliceBorderColor: '#fff',
      left: 0,
      chartAreaWidth: 0,
      colors: [],
      height: 0,
      width: 0,
    };
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should initialize component', fakeAsync(() => {
    spyOnProperty(window, 'google').and.returnValue({
      visualization: {
        arrayToDataTable: () => {},
        PieChart: () => {
          return mockedChart;
        },
      },
      charts: {
        setOnLoadCallback: (callback: () => void) => {
          callback();
        },
      },
    } as unknown as typeof google);
    component.redrawChart();
    tick();
    component.ngAfterViewInit();
    tick();
    component.ngOnInit();
    tick();
  }));

  it('should initialize afterview init', fakeAsync(() => {
    spyOn(component, 'redrawChart').and.stub();
    spyOnProperty(window, 'google').and.returnValue({
      visualization: {
        PieChart: class Mockdraw {
          constructor(value: string) {}
          draw() {}
        },
      },
      charts: {
        setOnLoadCallback: (callback: () => void) => {
          callback();
        },
      },
    } as unknown as typeof google);
    component.pieChart = {
      nativeElement: null,
    };
    // This throws "Type 'null' is not assignable to
    // parameter of type 'Piechart'." We need to suppress this error
    // because of the need to test validations. This error is thrown
    // because the chart is not initialized.
    // @ts-ignore
    component.chart = null;
    component.ngAfterViewInit();
    tick();

    expect(component.redrawChart).toHaveBeenCalled();
  }));

  it('should not redraw chart', fakeAsync(() => {
    spyOnProperty(window, 'google').and.returnValue({
      visualization: {
        PieChart: class Mockdraw {
          constructor(value: string) {}
          draw() {}
        },
      },
      charts: {
        setOnLoadCallback: (callback: () => void) => {
          callback();
        },
      },
    } as unknown as typeof google);
    spyOn(component, 'redrawChart').and.stub();
    component.chart = mockedChart;

    component.ngAfterViewInit();
    tick();

    expect(component.redrawChart).not.toHaveBeenCalled();
  }));

  it('should redraw chart', fakeAsync(() => {
    spyOnProperty(window, 'google').and.returnValue({
      visualization: {
        PieChart: class Mockdraw {
          constructor(value: string) {}
          draw() {}
        },
      },
      charts: {
        setOnLoadCallback: (callback: () => void) => {
          callback();
        },
      },
    } as unknown as typeof google);
    spyOn(component, 'redrawChart').and.stub();

    component.ngOnInit();
    tick();
    resizeEvent.emit();
    tick();

    expect(component.redrawChart).toHaveBeenCalled();
  }));

  it('should load Google Charts via InsertScriptService when google is not loaded', fakeAsync(() => {
    let googleValue: unknown = undefined;
    spyOnProperty(window, 'google').and.callFake(
      () => googleValue as typeof google
    );
    const chartsLoadSpy = jasmine.createSpy('chartsLoad');
    spyOn(component, 'redrawChart').and.stub();

    insertScriptService.loadScript.and.callFake(
      (_script: KNOWN_SCRIPTS, onLoadCb?: () => void) => {
        // Verify callback is a safe no-op if google is still undefined.
        onLoadCb?.();

        googleValue = {
          charts: {
            load: chartsLoadSpy,
            setOnLoadCallback: (callback: () => void) => {
              (googleValue as Record<string, unknown>).visualization = {
                PieChart: class Mockdraw {
                  constructor(value: string) {}
                  draw() {}
                },
              };
              callback();
            },
          },
        };
        onLoadCb?.();
        // Repeat callback invocation should not reload charts.
        onLoadCb?.();
        return true;
      }
    );

    component.pieChart = {
      nativeElement: null,
    };
    component.chart = null;
    component.ngAfterViewInit();
    tick();

    expect(insertScriptService.loadScript).toHaveBeenCalledWith(
      KNOWN_SCRIPTS.GOOGLE_CHARTS,
      jasmine.any(Function)
    );
    expect(chartsLoadSpy).toHaveBeenCalledTimes(1);
    expect(chartsLoadSpy).toHaveBeenCalledWith('current', {
      packages: ['corechart'],
    });
    expect(component.redrawChart).toHaveBeenCalled();
  }));

  it('should skip loading script when google.visualization.PieChart is already available', fakeAsync(() => {
    const chartsLoadSpy = jasmine.createSpy('chartsLoad');
    spyOnProperty(window, 'google').and.returnValue({
      visualization: {
        PieChart: class Mockdraw {
          constructor(value: string) {}
          draw() {}
        },
      },
      charts: {
        load: chartsLoadSpy,
        setOnLoadCallback: (callback: () => void) => {
          callback();
        },
      },
    } as unknown as typeof google);
    spyOn(component, 'redrawChart').and.stub();

    component.pieChart = {
      nativeElement: null,
    };
    component.chart = null;
    component.ngAfterViewInit();
    tick();

    expect(insertScriptService.loadScript).not.toHaveBeenCalled();
    expect(chartsLoadSpy).not.toHaveBeenCalled();
    expect(component.redrawChart).toHaveBeenCalled();
  }));

  it('should not throw in redrawChart when google is undefined or chart is uninitialized', () => {
    const drawSpy = spyOn(mockedChart, 'draw');
    spyOnProperty(window, 'google').and.returnValue(
      undefined as unknown as typeof google
    );

    expect(() => component.redrawChart()).not.toThrowError();
    expect(drawSpy).not.toHaveBeenCalled();

    component.chart = null;
    expect(() => component.redrawChart()).not.toThrowError();
    expect(drawSpy).not.toHaveBeenCalled();
  });
});
