import type { DrawerPosition, DrawerSize } from './Drawer.types'

export const getSizeClasses = (size: DrawerSize, isHorizontal: boolean): string => {
  const sizeClasses: Record<DrawerSize, string> = {
    xs: isHorizontal ? 'w-[min(256px,100%)]' : 'h-[min(256px,100%)]',
    sm: isHorizontal ? 'w-[min(320px,100%)]' : 'h-[min(320px,100%)]',
    md: isHorizontal ? 'w-[min(450px,100%)] max-sm:w-full' : 'h-[min(450px,100%)]',
    lg: isHorizontal ? 'w-[min(600px,100%)] max-sm:w-full' : 'h-[min(600px,100%)]',
    xl: isHorizontal ? 'w-[min(800px,100%)] max-sm:w-full' : 'h-[min(800px,100%)]',
    '1/4': isHorizontal ? 'w-[min(100%,max(360px,25%))] max-sm:w-full' : 'h-[min(100%,max(240px,25%))]',
    '1/3': isHorizontal ? 'w-[min(100%,max(360px,33.33%))] max-sm:w-full' : 'h-[min(100%,max(240px,33.33%))]',
    '1/2': isHorizontal ? 'w-[min(100%,max(360px,50%))] max-sm:w-full' : 'h-[min(100%,max(240px,50%))]',
    '2/3': isHorizontal ? 'w-[min(100%,max(360px,66.66%))] max-sm:w-full' : 'h-[min(100%,max(240px,66.66%))]',
    '3/4': isHorizontal ? 'w-[min(100%,max(360px,75%))] max-sm:w-full' : 'h-[min(100%,max(240px,75%))]',
    full: isHorizontal ? 'w-full' : 'h-full',
  }
  return sizeClasses[size]
}

export const getTransformClass = (isOpen: boolean, position: DrawerPosition): string => {
  if (!isOpen) {
    switch (position) {
      case 'right': return 'translate-x-full'
      case 'left': return '-translate-x-full'
      case 'top': return '-translate-y-full'
      case 'bottom': return 'translate-y-full'
      default: return ''
    }
  }
  return 'translate-x-0 translate-y-0'
}
