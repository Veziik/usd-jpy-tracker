# USD/JPY Tracker - Master Roadmap

## Project Vision
Lightweight, containerized web service tracking USD to JPY conversion rates with real-time updates, historical graphs, and statistical analysis.

## Execution Strategy
- **MINIMAL ATOMIC SLICES**: Each phase = ONE feature only
- **PARALLEL EXECUTION**: Letter-designated PRPs (2a, 2b) run simultaneously
- **100% TEST COVERAGE**: Required before progression
- **AGENT-FIRST**: All work delegated to specialized agents

## Phase Overview

### ✅ Phase 1: Foundation (COMPLETE)
**Single PRP** - Static display with wake-lock
- Hardcoded "1 USD = 150.25 JPY"
- Screen wake-lock functionality
- Docker containerization
- **Status**: COMPLETE

### 📦 Phase 2: API Integration (2 Parallel PRPs)
**Phase 2a**: Backend API Service
- Express.js API on port 8001
- External API integration (exchangerate-api.com)
- Rate caching (5 minutes)
- **Agents**: backend-agent, api-contract-manager, database-optimizer

**Phase 2b**: Frontend Integration (parallel with 2a)
- Connect to backend API
- Auto-refresh (30 seconds)
- Error handling UI
- **Agents**: ui-developer-agent, frontend-developer, error-detective

**Dependencies**: Phase 1 complete
**Execution**: 2a || 2b (parallel)

### 📊 Phase 3: Graph Visualization (2 Parallel PRPs)
**Phase 3a**: Graph Library Setup
- Chart.js integration
- GraphManager infrastructure
- Responsive canvas
- **Agents**: ui-developer-agent, javascript-pro, frontend-developer

**Phase 3b**: Graph Rendering (parallel with 3a)
- Live data plotting
- Real-time updates
- Animation config
- **Agents**: javascript-pro, frontend-developer, ui-visual-validator

**Dependencies**: Phase 2 complete
**Execution**: 3a || 3b (parallel)

### 🕐 Phase 4: Time Range Selection (2 Parallel PRPs)
**Phase 4a**: Time Range UI
- 6 time range buttons (1D, 1W, 1M, 3M, 6M, 1Y)
- Responsive button group
- Active state management
- **Agents**: ui-developer-agent, javascript-pro, ui-ux-designer

**Phase 4b**: Data Filtering Logic (parallel with 4a)
- Time-based filtering algorithms
- Chart axis updates
- Performance optimization
- **Agents**: javascript-pro, data-engineer, performance-engineer

**Dependencies**: Phase 3 complete
**Execution**: 4a || 4b (parallel)

### 📈 Phase 5: Statistical Overlays (2 Parallel PRPs)
**Phase 5a**: Statistical Calculations
- 30-day running average
- ±1 standard deviation bands
- Efficient algorithms
- **Agents**: data-scientist, javascript-pro, ml-engineer

**Phase 5b**: Statistical Visualization (parallel with 5a)
- Overlay rendering
- Toggle controls
- Statistics display
- **Agents**: ui-developer-agent, javascript-pro, ui-visual-validator

**Dependencies**: Phase 4 complete
**Execution**: 5a || 5b (parallel)

## Execution Timeline

```mermaid
gantt
    title USD/JPY Tracker Development Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1
    Foundation (Complete)    :done, p1, 2024-01-01, 1d
    
    section Phase 2
    Backend API (2a)         :p2a, after p1, 2d
    Frontend Integration (2b) :p2b, after p1, 2d
    
    section Phase 3
    Graph Library (3a)       :p3a, after p2a, 2d
    Graph Rendering (3b)     :p3b, after p2a, 2d
    
    section Phase 4
    Time Range UI (4a)       :p4a, after p3a, 1d
    Data Filtering (4b)      :p4b, after p3a, 1d
    
    section Phase 5
    Statistics Calc (5a)     :p5a, after p4a, 2d
    Statistics Viz (5b)      :p5b, after p4a, 2d
```

## Success Metrics Per Phase

### Phase 2 Success Criteria
- [ ] API responds < 100ms
- [ ] Frontend updates every 30s
- [ ] Error states handled gracefully
- [ ] 100% test coverage

### Phase 3 Success Criteria
- [ ] Graph renders in < 200ms
- [ ] Smooth animations
- [ ] Responsive on all devices
- [ ] 100% test coverage

### Phase 4 Success Criteria
- [ ] Time range switch < 50ms
- [ ] Data filters correctly
- [ ] No UI jank
- [ ] 100% test coverage

### Phase 5 Success Criteria
- [ ] Statistics calculate < 100ms
- [ ] Accurate 30-day average
- [ ] Correct std dev bands
- [ ] 100% test coverage

## Parallel Execution Commands

```bash
# Phase 2 (Parallel)
/parallel-run backend-agent,ui-developer-agent,api-contract-manager,frontend-developer,test-guardian,security-scanner

# Phase 3 (Parallel)
/parallel-run ui-developer-agent,javascript-pro,frontend-developer,ui-visual-validator,test-automator,performance-engineer

# Phase 4 (Parallel)
/parallel-run ui-developer-agent,javascript-pro,data-engineer,ui-ux-designer,performance-engineer,test-guardian

# Phase 5 (Parallel)
/parallel-run data-scientist,javascript-pro,ui-developer-agent,ml-engineer,ui-visual-validator,test-automator
```

## Risk Mitigation

### API Risks (Phase 2)
- **Risk**: External API down
- **Mitigation**: Cache last known rate, show stale data warning

### Performance Risks (Phase 3-5)
- **Risk**: Graph rendering slow with many data points
- **Mitigation**: Data decimation, viewport culling

### Browser Compatibility (All Phases)
- **Risk**: Features not supported
- **Mitigation**: Progressive enhancement, polyfills

## Test Coverage Requirements

Every phase requires 100% coverage across:
1. Browser Tests (Playwright)
2. Unit Tests (Jest)
3. Integration Tests
4. Visual Regression Tests
5. Accessibility Tests
6. Performance Tests
7. Security Tests
8. E2E Tests
9. Contract Tests
10. Smoke Tests
11. Load Tests

## Final Deliverable

By Phase 5 completion:
- ✅ Live USD/JPY tracking
- ✅ Interactive graph with 6 time ranges
- ✅ 30-day running average
- ✅ ±1 standard deviation bands
- ✅ Screen wake-lock (never dims)
- ✅ Containerized deployment
- ✅ 100% test coverage
- ✅ Sub-second performance

## PRP File Locations

```
/home/daniel/usd-jpy-tracker/PRPs/
├── phase-1-foundation.md          ✅ Complete
├── phase-2a-backend-api.md        📦 Ready
├── phase-2b-frontend-integration.md 📦 Ready
├── phase-3a-graph-library-setup.md  📦 Ready
├── phase-3b-graph-rendering.md      📦 Ready
├── phase-4a-time-range-ui.md        📦 Ready
├── phase-4b-data-filtering.md       📦 Ready
├── phase-5a-statistical-calculations.md 📦 Ready
├── phase-5b-statistical-overlays.md    📦 Ready
└── MASTER-ROADMAP.md                   📋 This file
```

---
**Next Step**: Execute Phase 2a and 2b in parallel using specialized agents.