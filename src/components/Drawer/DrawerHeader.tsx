import React, { useContext } from 'react'
import { XIcon } from '../Icons'
import { IconButton } from '../Button'
import { useRinjaniLocale } from '../../i18n'
import { DrawerContext } from './Drawer'
import type { DrawerHeaderProps } from './Drawer.types'

export const DrawerHeader: React.FC<DrawerHeaderProps> = ({ title, subtitle, onClose }) => {
  const drawer = useContext(DrawerContext)
  const { messages } = useRinjaniLocale()

  return (
    <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4 shrink-0">
      <div className="flex flex-col">
        <h3 id={drawer?.titleId} className="text-sm font-semibold text-neutral-900 leading-none">{title}</h3>
        {subtitle && <p className="mt-1 text-xs font-normal text-neutral-500">{subtitle}</p>}
      </div>
      <IconButton 
        type="button"
        variant="text" 
        size="sm" 
        color="danger"
        aria-label={messages.common.close}
        icon={<XIcon />} 
        onClick={onClose} 
      />
    </div>
  )
}
