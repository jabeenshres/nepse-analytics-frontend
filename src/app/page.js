import React from 'react'
import Homee from './Home/page'

async function page({ searchParams }) {
  return (
    <div>
      <Homee searchParams={searchParams} />
    </div>
  )
}
export default page;
