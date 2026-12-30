import { useInventory } from '../state/InventoryContext.jsx';

export default function BranchSelector({ id = 'branch-select', label = 'Active branch' }) {
  const { branches, selectedBranchId, selectBranch } = useInventory();

  return (
    <label htmlFor={id} className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider text-text-secondary">
      <span className="font-display font-semibold">{label}</span>
      <select
        id={id}
        value={selectedBranchId}
        onChange={(event) => selectBranch(event.target.value)}
        className="border border-edge bg-bg-elevated px-3 py-2 font-mono text-sm text-text-primary focus:border-accent"
      >
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.code} / {branch.name}
          </option>
        ))}
      </select>
    </label>
  );
}
