<script lang="ts">
  interface Props {
    /** CTRL's two peaks, or the mirrored pair Tenacity AI wore */
    product?: 'ctrl' | 'ai'
  }

  const { product = 'ctrl' }: Props = $props()
</script>

<!-- Both marks are redrawn from the products' own logo files and take the
     colour of the text around them -->
{#if product === 'ai'}
  <svg class="mark" viewBox="40 96 432 320" aria-hidden="true">
    <path d="M130.785 408.801H46.8098L212.36 105.632C213.657 104.108 215.573 103.201 217.622 103.199C220.153 103.197 222.485 104.578 223.699 106.8C254.184 162.541 388.858 408.801 388.858 408.801H306.654L217.727 248.032L130.785 408.801Z" />
    <path d="M404.735 408.801H465.04C465.04 408.801 366.224 228.511 339.194 179.572C337.525 176.546 335.893 174.756 332.435 174.756C328.979 174.756 327.125 177.435 326.066 179.845L302.68 222.605L404.735 408.801Z" />
  </svg>
{:else}
  <svg class="mark" viewBox="150 380 1750 1290" aria-hidden="true">
    <path transform="translate(-2245.02 -15.0559)" d="M3073.09,1650.56L2737.03,1650.56L3399.55,437.291C3404.74,431.191 3412.41,427.561 3420.61,427.555C3430.74,427.547 3440.07,433.072 3444.93,441.963C3566.93,665.038 4105.89,1650.56 4105.89,1650.56L3776.91,1650.56L3421.03,1007.17L3073.09,1650.56Z" />
    <path transform="translate(-2242.74 -15.0559)" d="M2671.21,1650.56L2429.87,1650.56C2429.87,1650.56 2825.33,929.046 2933.5,733.194C2940.18,721.084 2946.71,713.923 2960.55,713.923C2974.38,713.923 2981.8,724.644 2986.04,734.286L3079.63,905.412L2671.21,1650.56Z" />
  </svg>
{/if}

<style lang="scss">
  .mark {
    display: block;
    height: 1em;
    width: auto;
    fill: currentColor;
  }
</style>
