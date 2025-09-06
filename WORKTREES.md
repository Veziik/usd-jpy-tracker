# USD/JPY Tracker - Git Worktrees

## Current Worktrees

### Main Repository
- **Path**: `/home/daniel/usd-jpy-tracker`
- **Branch**: `master`
- **Purpose**: Main development, Phase 1 Foundation (Complete)

### Phase 2a: Backend API Service
- **Path**: `/home/daniel/phase-2a`
- **Branch**: `phase-2a-backend-api`
- **PRP**: `/home/daniel/usd-jpy-tracker/PRPs/phase-2a-backend-api.md`
- **Purpose**: Express.js API on port 8001 for live USD/JPY rates
- **Status**: Ready for implementation

### Phase 2b: Frontend API Integration
- **Path**: `/home/daniel/phase-2b`
- **Branch**: `phase-2b-frontend-integration`
- **PRP**: `/home/daniel/usd-jpy-tracker/PRPs/phase-2b-frontend-integration.md`
- **Purpose**: Connect frontend to backend API, auto-refresh
- **Status**: Ready for implementation

## Commands

### Navigate to Worktrees
```bash
# Main repository
cd /home/daniel/usd-jpy-tracker

# Phase 2a - Backend API
cd /home/daniel/phase-2a

# Phase 2b - Frontend Integration
cd /home/daniel/phase-2b
```

### Create Additional Worktrees (Future Phases)
```bash
# Phase 3a - Graph Library Setup
git worktree add -b phase-3a-graph-library ../phase-3a master

# Phase 3b - Graph Rendering
git worktree add -b phase-3b-graph-rendering ../phase-3b master

# Phase 4a - Time Range UI
git worktree add -b phase-4a-time-range-ui ../phase-4a master

# Phase 4b - Data Filtering
git worktree add -b phase-4b-data-filtering ../phase-4b master

# Phase 5a - Statistical Calculations
git worktree add -b phase-5a-statistical-calc ../phase-5a master

# Phase 5b - Statistical Overlays
git worktree add -b phase-5b-statistical-overlay ../phase-5b master
```

### Manage Worktrees
```bash
# List all worktrees
git worktree list

# Remove a worktree
git worktree remove ../phase-2a

# Prune stale worktrees
git worktree prune
```

## Parallel Development Workflow

1. **Phase 2a and 2b** can be developed simultaneously:
   - Developer 1: `cd /home/daniel/phase-2a` - Build backend API
   - Developer 2: `cd /home/daniel/phase-2b` - Integrate frontend

2. **Merge when complete**:
   ```bash
   # From main repository
   cd /home/daniel/usd-jpy-tracker
   git merge phase-2a-backend-api
   git merge phase-2b-frontend-integration
   ```

3. **Clean up after merge**:
   ```bash
   git worktree remove ../phase-2a
   git worktree remove ../phase-2b
   git branch -d phase-2a-backend-api
   git branch -d phase-2b-frontend-integration
   ```

## Benefits of Worktrees

- **Parallel Development**: Multiple phases simultaneously without branch switching
- **Clean Separation**: Each phase has its own working directory
- **No Stashing**: Switch between phases without losing changes
- **Fast Context Switching**: Move between phases instantly
- **Isolated Testing**: Test each phase independently

## Current Status

✅ **Phase 1**: Complete (main repository)
🚧 **Phase 2a**: Worktree created, ready for implementation
🚧 **Phase 2b**: Worktree created, ready for implementation
📋 **Phase 3-5**: PRPs created, worktrees pending