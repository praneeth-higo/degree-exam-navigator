import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DataTable, type TableColumn } from './DataTable';

interface Row { id: string; name: string }
const rows: Row[] = [{ id: 'a', name: 'Charlie' }, { id: 'b', name: 'Alice' }, { id: 'c', name: 'Bob' }];
const columns: TableColumn<Row>[] = [
  { key: 'name', label: 'Name', value: row => row.name },
  { key: 'actions', label: 'Actions', sortable: false, value: () => '' },
];
const cells = () => screen.getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell').slice(0, 2).map(cell => cell.textContent));

describe('DataTable', () => {
  it('numbers rows 1..n in the order shown, also after sorting', () => {
    render(<DataTable rows={rows} columns={columns} rowKey={row => row.id} numbered />);
    expect(cells()).toEqual([['1', 'Charlie'], ['2', 'Alice'], ['3', 'Bob']]);
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(cells()).toEqual([['1', 'Alice'], ['2', 'Bob'], ['3', 'Charlie']]);
  });
  it('has no number column unless asked', () => {
    render(<DataTable rows={rows} columns={columns} rowKey={row => row.id} />);
    expect(screen.queryByRole('columnheader', { name: '#' })).toBeNull();
  });
  it('offers sorting only on sortable columns', () => {
    render(<DataTable rows={rows} columns={columns} rowKey={row => row.id} />);
    expect(screen.getByRole('button', { name: 'Name' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
  });
  it('reports shown, filtered and unfiltered totals', () => {
    const { rerender } = render(<DataTable rows={rows} columns={columns} rowKey={row => row.id} footer total={3} />);
    expect(screen.getByText('Showing 3 of 3 records')).toBeTruthy();
    rerender(<DataTable rows={rows.slice(0, 2)} columns={columns} rowKey={row => row.id} footer total={3} limit={1} />);
    expect(screen.getByText('Showing 1 of 2 records (filtered from 3 in total). Search to narrow the list.')).toBeTruthy();
  });
});
