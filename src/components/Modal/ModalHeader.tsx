import React, { useContext } from 'react'
import { XIcon } from '../Icons'
import { IconButton } from '../Button'
import { useRinjaniLocale } from '../../i18n'
import { ModalContext } from './Modal'
import type { ModalHeaderProps } from './Modal.types'

export const ModalHeader: React.FC<ModalHeaderProps> = ({ title, subtitle, onClose }) => {
  const modal = useContext(ModalContext)
  const { messages } = useRinjaniLocale()

  return (
    <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4 shrink-0">
      <div className="flex flex-col">
        <h3 id={modal?.titleId} className="text-lg font-semibold text-neutral-900 leading-none">{title}</h3>
        {subtitle && <p className="mt-1 text-xs font-normal text-neutral-500">{subtitle}</p>}
      </div>
      {onClose && (
        <IconButton 
          type="button"
          variant="text" 
          size="sm" 
          color="danger"
          aria-label={messages.common.close}
          icon={<XIcon />} 
          onClick={onClose} 
        />
      )}
    </div>
  )
}
