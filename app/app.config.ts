export default defineAppConfig({
  ui: {
    colors: {
      primary: 'primary',
      neutral: 'secondary',
    },
    button: {
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class: 'll-primary-action',
        },
      ],
    },
  }
})

