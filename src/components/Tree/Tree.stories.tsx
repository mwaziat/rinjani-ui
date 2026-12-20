import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Tree } from './Tree'
import type { TreeNodeData, TreeProps } from './Tree.types'

const sampleData: TreeNodeData[] = [
  {
    id: '1',
    label: 'Root Node 1',
    children: [
      {
        id: '1-1',
        label: 'Child Node 1.1',
      },
      {
        id: '1-2',
        label: 'Child Node 1.2',
        children: [
          {
            id: '1-2-1',
            label: 'Grandchild Node 1.2.1',
          },
        ],
      },
    ],
  },
  {
    id: '2',
    label: 'Root Node 2',
    children: [
      {
        id: '2-1',
        label: 'Child Node 2.1',
      },
    ],
  },
]

const meta: Meta<typeof Tree> = {
  title: 'Components/Tree',
  component: Tree,
  tags: ['autodocs'],
  argTypes: {
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral'],
    },
    size: {
      control: 'select',
      options: ['xxs', 'xs', 'sm', 'md', 'lg', 'xl'],
    },
    variant: {
      control: 'select',
      options: ['minimal', 'lined', 'filled'],
    },
    actionsOnHover: { control: 'boolean' },
    defaultExpanded: { control: 'boolean' },
    showRootAction: { control: 'boolean' },
  },
  args: {
    data: sampleData,
    title: 'Directory Structure',
    description: 'Manage files and folders',
    color: 'primary',
    size: 'sm',
    variant: 'lined',
    defaultExpanded: true,
    actionsOnHover: true,
  },
}

export default meta
type Story = StoryObj<typeof Tree>

export const Showcase: Story = {
  render: () => {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200 w-full xl:col-span-2">
          <h2 className="text-xl font-bold text-neutral-800 mb-6">Tree Variants</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 mb-4">Minimal</h3>
              <div className="border border-neutral-200 rounded-xl">
                <Tree data={sampleData} variant="minimal" color="primary" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 mb-4">Lined</h3>
              <div className="border border-neutral-200 rounded-xl">
                <Tree data={sampleData} variant="lined" color="secondary" />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 mb-4">Filled</h3>
              <div className="border border-neutral-200 rounded-xl">
                <Tree data={sampleData} variant="filled" color="success" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  },
}

export const Playground: Story = {}

const makeChildren = (parentId: string): Promise<TreeNodeData[]> =>
  new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        Array.from({ length: 3 }).map((_, index) => {
          const id = `${parentId}-${index + 1}`
          const isEndChild = parentId.split('-').length >= 3
          return {
            id,
            label: `Node ${id}`,
            hasChildren: !isEndChild,
            isEndChild,
          }
        }),
      )
    }, 700)
  })

const lazyRoots: TreeNodeData[] = [
  { id: 'A', label: 'Node A', hasChildren: true },
  { id: 'B', label: 'Node B', hasChildren: true },
]

const LazyLoadingDemo = (args: Partial<TreeProps>) => {
  const [treeData, setTreeData] = useState<TreeNodeData[]>(lazyRoots)
  return (
    <div className="max-w-xl">
      <Tree
        {...args}
        data={treeData}
        onDataChange={setTreeData}
        loadChildren={(node) => makeChildren(String(node.id))}
        onLoadError={(node, error) => console.error('load failed', node, error)}
      />
    </div>
  )
}

export const LazyLoading: Story = {
  args: {
    defaultExpanded: false,
    variant: 'lined',
    size: 'md',
    title: 'Lazy Directory',
    description: 'Expand a node to fetch its children',
  },
  render: (args) => <LazyLoadingDemo {...args} />,
}

const deepHierarchyData: TreeNodeData[] = [
  {
    id: 'l1',
    label: 'Zone A - Fast Moving Storage',
    children: [
      {
        id: 'l2',
        label: 'Rack A01 - Main Aisle',
        children: [
          {
            id: 'l3',
            label: 'Shelf A01-01 - Upper Tier',
            children: [
              {
                id: 'l4',
                label: 'Bin A01-01-01 - Electronics',
                children: [
                  {
                    id: 'l5',
                    label: 'Tray A01-01-01-A - Sensors',
                    children: [
                      {
                        id: 'l6',
                        label: 'Slot A01-01-01-A-01 - Microcontrollers',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]

export const DeepMobileResponsive: Story = {
  render: () => (
    <div className="space-y-6">
      <div className="max-w-93.75">
        <Tree
          title="Storage Hierarchy (6 Levels)"
          description="Actions stack below labels on mobile with compact indentation and horizontal scroll."
          data={deepHierarchyData}
          variant="lined"
          size="sm"
          defaultExpanded
          expandedKeys={['l1', 'l2', 'l3', 'l4', 'l5']}
          onAddRoot={() => {}}
          renderNodeRight={(node) => (
            <span className="text-[11px] text-neutral-400">
              {Array.isArray(node.children) ? `${node.children.length} sub` : '0 sub'}
            </span>
          )}
          actions={{
            addChild: { onClick: () => {} },
            edit: { onClick: () => {} },
            delete: { onClick: () => {} },
            detail: { onClick: () => {} },
          }}
        />
      </div>
    </div>
  ),
}
