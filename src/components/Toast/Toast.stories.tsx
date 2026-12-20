import React from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { ToastContainer } from './ToastContainer'
import { Toast } from './Toast'
import { Button, IconButton } from '../Button'
import { PauseIcon, PlayIcon } from '../Icons/action'

const meta: Meta = {
  title: 'Components/Feedback/Toast',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  decorators: [
    (Story) => (
      <>
        <Story />
        <ToastContainer />
      </>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof ToastContainer>

export const Showcase: Story = {
  render: () => {
    const placements: Array<'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center' | 'top-full' | 'bottom-full'> = [
      'top-right', 'top-left', 'top-center', 'top-full', 
      'bottom-right', 'bottom-left', 'bottom-center', 'bottom-full'
    ]
    
    return (
      <div className="flex flex-col gap-6 w-full">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200 w-full">
          <h2 className="text-xl font-bold text-neutral-800 mb-6">Toast Types</h2>
          <div className="flex flex-wrap gap-4">
            <Button
              variant="outlined"
              color="neutral"
              onClick={() => Toast.show({ title: 'Default Toast', message: 'This is a standard default toast notification.' })}
            >
              Default
            </Button>
            <Button
              variant="filled"
              color="success"
              onClick={() => Toast.success({ title: 'Success!', message: 'Your changes have been saved successfully.' })}
            >
              Success
            </Button>
            <Button
              variant="filled"
              color="danger"
              onClick={() => Toast.error({ title: 'Error', message: 'There was a problem processing your request.' })}
            >
              Error
            </Button>
            <Button
              variant="filled"
              color="warning"
              onClick={() => Toast.warning({ title: 'Warning', message: 'Your session is about to expire.' })}
            >
              Warning
            </Button>
            <Button
              variant="filled"
              color="info"
              onClick={() => Toast.info({ title: 'Information', message: 'A new software update is available.' })}
            >
              Info
            </Button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200 w-full">
          <h2 className="text-xl font-bold text-neutral-800 mb-6">All Toast Placements</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {placements.map(placement => (
              <Button
                key={placement}
                variant="soft"
                color={placement.includes('bottom') ? 'secondary' : 'primary'}
                onClick={() => Toast.info({ 
                  title: `Placement: ${placement}`, 
                  message: `This toast is configured to appear at the ${placement} position of the screen.`, 
                  placement 
                })}
              >
                {placement}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200 w-full">
          <h2 className="text-xl font-bold text-neutral-800 mb-6">Advanced Features</h2>
          <div className="flex flex-wrap gap-4">
            <Button
              variant="soft"
              color="danger"
              onClick={() => Toast.error({ 
                title: 'Persistent Toast', 
                message: 'This toast has duration: 0 and will not close until you click the X button.',
                duration: 0
              })}
            >
              No Auto-Dismiss (0ms)
            </Button>
            <Button
              variant="soft"
              color="neutral"
              onClick={() => Toast.show('This is just a simple string message without any title or specific type.')}
            >
              String Only Message
            </Button>
            <Button
              variant="soft"
              color="success"
              onClick={() => Toast.success({ 
                title: 'Fast Toast', 
                message: 'This toast disappears after just 2 seconds.',
                duration: 2000
              })}
            >
              Short Duration (2s)
            </Button>
            <Button
              variant="outlined"
              color="info"
              onClick={() => {
                const id = Toast.info({ title: 'Manual Dismiss', message: 'This toast will be closed programmatically in 3 seconds.', duration: 0 })
                setTimeout(() => Toast.dismiss(id), 3000)
              }}
            >
              Programmatic Dismiss
            </Button>
          </div>
        </div>
      </div>
    )
  }
}

export const Playground: Story = {
  argTypes: {
    title: { control: 'text' },
    message: { control: 'text' },
    type: {
      control: 'select',
      options: ['success', 'error', 'warning', 'info', 'default']
    },
    placement: {
      control: 'select',
      options: ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'top-center', 'bottom-center', 'top-full', 'bottom-full']
    },
    duration: { control: 'number' }
  },
  args: {
    title: 'Playground Toast',
    message: 'Change the controls below to test different configurations!',
    type: 'default',
    placement: 'top-right',
    duration: 5000
  },
  render: (args) => {
    return (
      <Button 
        variant="filled" 
        color="primary" 
        onClick={() => Toast.show(args as import('./Toast.types').ToastOptions)}
      >
        Trigger Playground Toast
      </Button>
    )
  }
}

export const CustomLayoutsAndControls: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="soft"
        color="primary"
        onClick={() =>
          Toast.info({
            title: 'Message Archived',
            message: 'Click Pause to hold the timer (pauseOnHover: false).',
            duration: 5000,
            pauseOnHover: false,
            actions: ({ isPaused, togglePause, close }) => (
              <>
                <IconButton
                  size="xxs"
                  variant="soft"
                  color="primary"
                  icon={isPaused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
                  title={isPaused ? 'Resume' : 'Pause'}
                  onClick={togglePause}
                />
                <Button size="xxs" variant="text" color="neutral" onClick={close}>
                  Dismiss
                </Button>
              </>
            ),
          })
        }
      >
        Pause / Resume Controls
      </Button>

      <Button
        variant="outlined"
        color="secondary"
        onClick={() =>
          Toast.show({
            duration: 5000,
            closeButton: false,
            hideProgressBar: true,
            children: ({ close }) => (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900">Email Received</h4>
                  <p className="text-xs text-neutral-500">You received a new email from somebody.</p>
                </div>
                <div className="flex flex-col gap-1 border-l border-neutral-100 pl-3">
                  <button type="button" onClick={close} className="text-xs font-semibold text-primary-600 hover:underline">
                    Reply
                  </button>
                  <button type="button" onClick={close} className="text-xs text-neutral-500 hover:underline">
                    Ignore
                  </button>
                </div>
              </div>
            ),
          })
        }
      >
        Split Reply / Ignore (No Close)
      </Button>

      <Button
        variant="filled"
        color="neutral"
        onClick={() =>
          Toast.show({
            duration: 0,
            hideProgressBar: true,
            children: ({ close }) => (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  close()
                }}
              >
                <h4 className="text-sm font-semibold text-neutral-900">Feedback</h4>
                <p className="text-xs text-neutral-500">Your feedback is valuable</p>
                <textarea
                  rows={2}
                  placeholder="Write your feedback..."
                  className="w-full rounded-md border border-neutral-300 p-2 text-xs outline-none focus:border-primary-500"
                />
                <Button type="submit" size="xs" variant="filled" color="neutral" className="w-full">
                  Submit Feedback
                </Button>
              </form>
            ),
          })
        }
      >
        Form Inside Toast
      </Button>
    </div>
  ),
}
